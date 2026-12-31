const fs = require("fs");

const readText = (path) => fs.readFileSync(path, "utf8").replace(/^\uFEFF/, "");
const icon = "./assets/images/logo.png";
const appPath = "app.json";
const layoutPath = "src/app/_layout.tsx";

if (!fs.existsSync(icon)) {
  throw new Error("Sprout logo not found at assets/images/logo.png.");
}

const pkg = JSON.parse(readText("package.json"));
if (!pkg.dependencies?.["expo-splash-screen"]) {
  throw new Error("Run npx expo install expo-splash-screen and then run this script again.");
}

const config = JSON.parse(readText(appPath));
const expo = config.expo;
if (!expo || !expo.android || !expo.android.package) {
  throw new Error("Unexpected app.json configuration. No files were modified.");
}

let layout = readText(layoutPath);
const marker = "// Sprout native launch screen";
if (!layout.includes(marker)) {
  const rootPattern = /export\s+default\s+function\s+RootLayout\s*\(\s*\)\s*\{/;
  if (!rootPattern.test(layout)) {
    throw new Error("RootLayout function not found. No files were modified.");
  }

  layout = 'import * as SproutSplashScreen from "expo-splash-screen";\n'
    + 'import { Platform as SplashPlatform } from "react-native";\n'
    + 'import { useEffect as useSplashEffect } from "react";\n'
    + layout.replace(rootPattern, (match) => `// Sprout native launch screen
// Prevent the OS splash from disappearing before the first app render.
// The web/server bundle must not execute native splash-screen methods.
if (SplashPlatform.OS !== "web") {
  void SproutSplashScreen.preventAutoHideAsync().catch(() => undefined);
}

${match}
  useSplashEffect(() => {
    if (SplashPlatform.OS === "web") return;

    const timer = setTimeout(() => {
      void SproutSplashScreen.hideAsync().catch(() => undefined);
    }, 1200);

    return () => clearTimeout(timer);
  }, []);
`);
}

expo.icon = icon;
expo.android.icon = icon;
expo.android.adaptiveIcon = { foregroundImage: icon, backgroundColor: "#F8F9F6" };

const plugins = expo.plugins ?? [];
if (!Array.isArray(plugins)) throw new Error("Unexpected plugins configuration.");

const splashConfig = {
  image: icon,
  imageWidth: 180,
  resizeMode: "contain",
  backgroundColor: "#F8F9F6",
  dark: {
    image: icon,
    backgroundColor: "#F8F9F6",
  },
};

let replaced = false;
expo.plugins = plugins.flatMap((entry) => {
  const name = typeof entry === "string" ? entry : Array.isArray(entry) ? entry[0] : null;
  if (name !== "expo-splash-screen") return [entry];
  if (replaced) return [];
  replaced = true;
  return [["expo-splash-screen", splashConfig]];
});
if (!replaced) expo.plugins.push(["expo-splash-screen", splashConfig]);

// Remove legacy splash overrides, which may still reference the Expo artwork.
delete expo.splash;
delete expo.android.splash;

fs.writeFileSync(appPath, JSON.stringify(config, null, 2) + "\n");
fs.writeFileSync(layoutPath, layout);
console.log("Sprout launcher icon and branded launch screen configured.");
console.log("Existing Android package and EAS project association were preserved.");
