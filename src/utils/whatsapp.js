export function linkWhatsApp(telefono, mensaje = "") {
  if (!telefono) return "";
  let num = String(telefono).replace(/\D/g, "");

  if (num.startsWith("0")) num = num.slice(1);
  if (!num.startsWith("54")) num = `549${num}`;
  else if (num.startsWith("54") && !num.startsWith("549")) {
    num = `549${num.slice(2)}`;
  }

  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : "";
  return `https://wa.me/${num}${texto}`;
}