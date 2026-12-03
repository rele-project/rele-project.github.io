// Loaded in <head> so the page never flashes the wrong theme. Dark is the default; a visitor's
// switch to light is kept in this browser only (localStorage), never sent anywhere.
(function () {
  var d = document.documentElement, k = "rele-theme";
  try { if (localStorage.getItem(k) === "light") d.setAttribute("data-theme", "light"); } catch (e) {}
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("theme");
    if (!b) return;
    b.hidden = false;
    b.addEventListener("click", function () {
      var light = d.getAttribute("data-theme") !== "light";
      if (light) d.setAttribute("data-theme", "light"); else d.removeAttribute("data-theme");
      b.setAttribute("aria-label", light ? "Switch to dark" : "Switch to light");
      try { light ? localStorage.setItem(k, "light") : localStorage.removeItem(k); } catch (e) {}
    });
  });
})();
