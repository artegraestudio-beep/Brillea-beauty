export async function loadStore() {
  const base = (Deno.env.get("PUBLIC_STORE_URL") || "").replace(/\/$/, "");
  if (!base) throw new Error("Falta PUBLIC_STORE_URL");
  const [productsResponse, configResponse] = await Promise.all([
    fetch(`${base}/data/products.json`, { headers: { Accept: "application/json" } }),
    fetch(`${base}/data/config.json`, { headers: { Accept: "application/json" } })
  ]);
  if (!productsResponse.ok || !configResponse.ok) throw new Error("No se ha podido leer el catálogo público");
  return {
    catalog: await productsResponse.json(),
    config: await configResponse.json()
  };
}

export function cents(amount: number) {
  return Math.round(amount * 100);
}
