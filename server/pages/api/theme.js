export default function handler(req, res) {
  // Simple demo API: allow overriding via query ?theme=etna
  const { theme } = req.query;
  if (theme) {
    return res.status(200).json({ theme });
  }

  // Default behavior: pretend API returns 'etna' for demo; change as needed
  return res.status(200).json({ theme: "base" });
}
