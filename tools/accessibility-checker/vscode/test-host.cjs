const assert = require('node:assert/strict');
const vscode = require('vscode');

// Run in an isolated Extension Development Host against the bundled extension.
exports.run = async () => {
  const { workspace, window, languages, commands } = vscode;
  const doc = await workspace.openTextDocument({
    language: 'html',
    content: '🎨 <img src="line.png">\r\n<button tabindex="4">Save</button>',
  });
  const editor = await window.showTextDocument(doc);
  const diagnostics = () =>
    languages.getDiagnostics(doc.uri).filter((d) => d.source === 'Accessibility Checker');
  async function waitFor(codes) {
    for (let i = 0; i < 100; i++) {
      if (
        diagnostics()
          .map((d) => d.code)
          .join() === codes.join()
      )
        return;
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    assert.deepEqual(
      diagnostics().map((d) => d.code),
      codes,
    );
  }
  await waitFor(['img-alt', 'positive-tabindex']);
  assert.equal(doc.getText(diagnostics()[0].range), '<img');
  for (const [title, remaining] of [
    ['Mark image', ['positive-tabindex']],
    ['Use natural', []],
  ]) {
    const actions = await commands.executeCommand(
      'vscode.executeCodeActionProvider',
      doc.uri,
      diagnostics()[0].range,
    );
    if (title === 'Mark image') assert.ok(actions.some((a) => a.title.startsWith('Add image description')));
    const fix = actions.find((action) => action.title.startsWith(title));
    assert.ok(fix?.edit, title);
    assert.ok(await workspace.applyEdit(fix.edit));
    await waitFor(remaining);
  }
  assert.match(doc.getText(), /<img alt="" src="line.png">/);
  assert.match(doc.getText(), /tabindex="0"/);
  await editor.edit((edit) =>
    edit.insert(
      new vscode.Position(0, 0),
      '<p style="color:#bbb;background:white">News</p><table><tr><th scope="column">Date</th></tr></table>',
    ),
  );
  await waitFor(['text-contrast', 'table-scope']);
  assert.equal(doc.getText(diagnostics()[0].range), '#bbb');
  for (const [prefix, remaining] of [
    ['Use #', ['table-scope']],
    ['Use scope', []],
  ]) {
    const actions = await commands.executeCommand(
      'vscode.executeCodeActionProvider',
      doc.uri,
      diagnostics()[0].range,
    );
    const action = actions.find((a) => a.title.startsWith(prefix));
    assert.ok(action?.edit, prefix);
    assert.ok(await workspace.applyEdit(action.edit));
    await waitFor(remaining);
  }
  await editor.edit((edit) => edit.insert(new vscode.Position(0, 0), '<!DOCTYPE html>'));
  await waitFor(['html-lang', 'page-title']);
  await commands.executeCommand('workbench.action.revertAndCloseActiveEditor');
};
