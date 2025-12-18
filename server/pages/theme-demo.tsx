import { useEffect, useState } from "react";
import { manifest } from "../tmp/import/manifest";

export default function ThemeDemo() {
  const [theme, setTheme] = useState<string | null>(null);
  const [Header, setHeader] = useState<any>(null);

  useEffect(() => {
    fetch("/api/theme")
      .then((r) => r.json())
      .then((data) => setTheme(data.theme || "base"))
      .catch(() => setTheme("base"));
  }, []);

  useEffect(() => {
    if (!theme) return;

    const loader = (manifest && manifest[theme]) || manifest["base"];
    if (!loader) return;

    // use manifest loader which returns a promise for the component
    loader()
      .then((m) => setHeader(() => m.default || m))
      .catch(() => manifest["base"]().then((m) => setHeader(() => m.default || m)));
  }, [theme]);

  if (!theme) return <p>Loading theme...</p>;
  if (!Header) return <p>Loading header...</p>;

  return (
    <div>
      <h1>Theme demo (theme: {theme})</h1>
      <Header />
    </div>
  );
}
