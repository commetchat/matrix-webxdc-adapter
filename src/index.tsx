/* @refresh reload */
import { render } from 'solid-js/web';
import 'solid-devtools';
import "./index.css"
import { Route, Router } from "@solidjs/router";
import RunnerPage from './pages/Runner';
import { applyTheme, argbFromHex, themeFromSourceColor } from '@material/material-color-utilities';
import WidgetPage from './pages/Widget';
import { applyMaterialTheme, getMissingColorMap } from './utils/apply_theme';
import IndexPage from './pages/Index';


const root = document.getElementById('root');

if (import.meta.env.DEV && !(root instanceof HTMLElement)) {
  throw new Error(
    'Root element not found. Did you forget to add it to your index.html? Or maybe the id attribute got misspelled?',
  );
}

var hasSetTheme = false;

try {
  const urlParams = new URLSearchParams(window.location.search)
  console.log(urlParams);

  var scheme = urlParams.get("chat.commet.color_scheme");
  if (scheme != null) {

    console.log(scheme);
    let colorScheme = JSON.parse(scheme!)

    console.log(colorScheme)

    applyMaterialTheme(colorScheme);
    hasSetTheme = true;
  }

} catch (e) {
  console.log("Failed to apply color scheme from URL");
  console.log(e)
}

if(!hasSetTheme) {
  const theme = themeFromSourceColor(argbFromHex('#ff00ff'));

  console.log(theme)

  applyTheme(theme, { target: document.body, dark: true });

  var missingColors = getMissingColorMap(theme, false);

  missingColors.forEach((val, key) => {
    document.body.style.setProperty(key, val);
  });
}


render(() => <Router>
  <Route path="/" component={IndexPage} />
  <Route path="/widget" component={WidgetPage} />
  <Route path="/runner" component={RunnerPage} />
</Router>, root!);
