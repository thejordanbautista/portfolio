import * as vscode from 'vscode';
import { writeLabel } from '../check.mjs';
import { analyze } from './analyze.mjs';

const source = 'Accessibility Checker';
const edits = new WeakMap();
const selector = { language: 'html' };

function diagnostic(doc, issue) {
  const start = doc.validatePosition(new vscode.Position(issue.line - 1, issue.column - 1));
  const text = doc.lineAt(start.line).text.slice(start.character);
  const width = text.match(/^<?[\w:-]+/)?.[0].length || 1;
  const range = doc.validateRange(new vscode.Range(start, start.translate(0, width)));
  const precise =
    issue.edit && issue.edit.end > issue.edit.start
      ? new vscode.Range(doc.positionAt(issue.edit.start), doc.positionAt(issue.edit.end))
      : range;
  const result = new vscode.Diagnostic(precise, issue.message, vscode.DiagnosticSeverity.Warning);
  result.source = source;
  result.code = issue.rule;
  if (issue.edit || issue.prompt) edits.set(result, issue);
  return result;
}

// Only offer explicit, local edits. Never invent a description or infer intent.
function fixes(doc, range, diagnostics) {
  return diagnostics.flatMap((d) => {
    const issue = edits.get(d);
    if (!issue || !range.intersection(d.range)) return [];
    const actions = [];
    if (issue.edit) {
      const fix = issue.edit;
      const edit = new vscode.WorkspaceEdit();
      edit.replace(doc.uri, new vscode.Range(doc.positionAt(fix.start), doc.positionAt(fix.end)), fix.text);
      const action = new vscode.CodeAction(fix.title, vscode.CodeActionKind.QuickFix);
      action.diagnostics = [d];
      action.edit = edit;
      actions.push(action);
    }
    if (issue.prompt) {
      const title = 'Add ' + issue.prompt.title.toLowerCase() + '…';
      const action = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix);
      action.diagnostics = [d];
      action.command = {
        title,
        command: 'htmlAccessibility.writeLabel',
        arguments: [doc.uri, doc.version, issue.prompt.start],
      };
      actions.push(action);
    }
    return actions;
  });
}

export function activate(context) {
  const { workspace, languages, commands, window } = vscode;
  const collection = languages.createDiagnosticCollection('htmlAccessibility');
  const timers = new Map();
  const versions = new Map();
  function clear(doc) {
    clearTimeout(timers.get(doc));
    timers.delete(doc);
    versions.delete(doc);
    collection.delete(doc.uri);
  }
  function scan(doc) {
    clear(doc);
    if (doc.isClosed || doc.languageId !== 'html') return;
    const settings = workspace.getConfiguration('htmlAccessibility', doc.uri);
    const { issues, note } = analyze(doc.getText(), {
      mode: settings.get('mode'),
      ignore: settings.get('ignore'),
    });
    const results = issues.map((issue) => diagnostic(doc, issue));
    if (note) {
      const info = new vscode.Diagnostic(
        new vscode.Range(0, 0, 0, 1),
        note,
        vscode.DiagnosticSeverity.Information,
      );
      info.source = source;
      results.unshift(info);
    }
    collection.set(doc.uri, results);
    versions.set(doc, doc.version);
    return results.length;
  }

  context.subscriptions.push(
    collection,
    {
      dispose() {
        for (const timer of timers.values()) clearTimeout(timer);
        timers.clear();
        versions.clear();
      },
    },
    workspace.onDidOpenTextDocument(scan),
    workspace.onDidCloseTextDocument(clear),
    workspace.onDidChangeTextDocument(({ document, contentChanges }) => {
      if (!contentChanges.length || document.languageId !== 'html') return;
      clearTimeout(timers.get(document));
      timers.set(
        document,
        setTimeout(() => scan(document), 300),
      );
    }),
    workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('htmlAccessibility')) workspace.textDocuments.forEach(scan);
    }),
    languages.registerCodeActionsProvider(
      selector,
      {
        provideCodeActions(doc, range) {
          return versions.get(doc) === doc.version ? fixes(doc, range, collection.get(doc.uri) ?? []) : [];
        },
      },
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] },
    ),
    commands.registerCommand('htmlAccessibility.writeLabel', async (uri, version, offset) => {
      const doc = workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
      if (!doc || versions.get(doc) !== version || doc.version !== version) return;
      const prompt = collection
        .get(doc.uri)
        ?.map((d) => edits.get(d)?.prompt)
        .find((p) => p && p.start === offset);
      if (!prompt) return;
      const input = await window.showInputBox({
        title: prompt.title,
        validateInput: (value) => (value.trim() ? undefined : 'Enter a non-empty label.'),
      });
      if (!input || doc.isClosed || doc.version !== version || versions.get(doc) !== version) return;
      const { start, end, text } = writeLabel(doc.getText(), prompt, input);
      const edit = new vscode.WorkspaceEdit();
      edit.replace(doc.uri, new vscode.Range(doc.positionAt(start), doc.positionAt(end)), text);
      await workspace.applyEdit(edit);
    }),
    commands.registerCommand('htmlAccessibility.check', async () => {
      const doc = window.activeTextEditor?.document;
      if (doc?.languageId !== 'html') return;
      if (scan(doc)) await commands.executeCommand('workbench.actions.view.problems');
      else window.setStatusBarMessage('Accessibility Checker · No findings in this HTML', 3000);
    }),
  );
  workspace.textDocuments.forEach(scan);
}
