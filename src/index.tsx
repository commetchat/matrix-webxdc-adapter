/* @refresh reload */
import { render } from 'solid-js/web';
import 'solid-devtools';
import "./index.css"
import { Route, Router } from "@solidjs/router";
import RunnerPage from './pages/Runner';
import { applyTheme, argbFromHex, themeFromSourceColor } from '@material/material-color-utilities';
import WidgetPage from './pages/Widget';
import { applyMaterialTheme } from './utils/apply_theme';


const root = document.getElementById('root');

if (import.meta.env.DEV && !(root instanceof HTMLElement)) {
  throw new Error(
    'Root element not found. Did you forget to add it to your index.html? Or maybe the id attribute got misspelled?',
  );
}


try {
  const urlParams = new URLSearchParams(window.location.search)
  console.log(urlParams);

  var scheme = urlParams.get("chat.commet.color_scheme");
  console.log(scheme);
  let colorScheme = JSON.parse(scheme!)

  console.log(colorScheme)

  applyMaterialTheme(colorScheme);

} catch (e) {
  console.log("Failed to apply color scheme from URL");
  console.log(e)

  const theme = themeFromSourceColor(argbFromHex('#ff0000'));

  applyTheme(theme, { target: document.body, dark: true });
}


render(() => <Router>
  <Route path="/widget" component={WidgetPage} />
  <Route path="/runner" component={RunnerPage} />
</Router>, root!);
