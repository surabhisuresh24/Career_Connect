// public/js/share-modal.js
document.addEventListener("DOMContentLoaded", () => {
  const shareButton = document.getElementById("share-button");
  const modal = document.getElementById("share-modal");
  const closeButton = document.getElementById("close-share");

  // Exit quietly if this page doesn't have the modal
  if (!shareButton || !modal) return;

  shareButton.addEventListener("click", () => {
    modal.classList.add("is-open");
  });

  closeButton?.addEventListener("click", () => {
    modal.classList.remove("is-open");
  });

  // Optional: close on backdrop click
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("is-open");
  });
});
