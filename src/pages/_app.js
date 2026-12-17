import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from 'next-themes';
import { Inter } from 'next/font/google';
import '../styles/globals.css';

const inter = Inter({ subsets: ['latin'] });

export default function App({ Component, pageProps }) {
  return (
    <ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem={false}>
      {/* reducedMotion="user" skips transform animations for visitors who
          turned on "reduce motion" in their OS settings. */}
      <MotionConfig reducedMotion="user">
        <div className={inter.className}>
          <Component {...pageProps} />
        </div>
      </MotionConfig>
    </ThemeProvider>
  );
}
