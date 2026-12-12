// The page works without this file. It only adds Copy buttons to checksums and fingerprints,
// and highlights the download buttons that match the visitor's operating system.
(function () {
  if (navigator.clipboard) {
    document.querySelectorAll("[data-copy]").forEach(function (b) {
      b.hidden = false;
      b.addEventListener("click", function () {
        navigator.clipboard.writeText(b.getAttribute("data-copy")).then(function () {
          var t = b.textContent;
          b.textContent = "Copied";
          setTimeout(function () { b.textContent = t; }, 1500);
        });
      });
    });
  }

  var ua = navigator.userAgent || "";
  var platform = (navigator.platform || "") + " " + ((navigator.userAgentData && navigator.userAgentData.platform) || "");
  var os = "";
  if (/android/i.test(ua)) os = "android";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "ios";
  else if (/windows/i.test(ua) || /windows/i.test(platform)) os = "windows";
  else if (/mac/i.test(ua) || /mac/i.test(platform)) os = "macos";
  else if (/linux/i.test(ua) || /linux/i.test(platform)) os = "linux";
  if (!os) return;

  document.querySelectorAll(".btn[data-os]").forEach(function (btn) {
    if (btn.getAttribute("data-os") === os) {
      btn.classList.add("recommended");
    } else {
      btn.classList.remove("primary");
      if (!btn.classList.contains("ghost")) btn.classList.add("ghost", "small");
    }
  });
})();