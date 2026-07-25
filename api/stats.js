export default async function handler(req, res) {
  try {
    const response = await fetch("https://api.countapi.xyz/get/tagwright-app/generations");
    const data = await response.json();
    return res.status(200).json({ total_generations: data.value || 0 });
  } catch (err) {
    return res.status(200).json({ total_generations: 0, note: "counter not started yet" });
  }
}
