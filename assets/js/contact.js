// Contacto. No envía nada si el correo del titular sigue en PENDIENTE.
import { loadJson, qs, rootOf } from "./util.js";

const root = rootOf();
const legal = await loadJson(root, "data/legal.json");
const form = qs("[data-contact]");
const status = qs("[data-contact-status]");
form?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  if (!legal.email || legal.email === "PENDIENTE") {
    if (status) status.textContent = "El correo de contacto sigue siendo un marcador. El mensaje no se ha enviado a ningún sitio.";
    return;
  }
  const data = Object.fromEntries(new FormData(form).entries());
  const href = `mailto:${encodeURIComponent(legal.email)}?subject=${encodeURIComponent("Consulta BRILLÉA BEAUTY")}&body=${encodeURIComponent(`${data.name}\n${data.email}\n\n${data.message}`)}`;
  location.href = href;
});
