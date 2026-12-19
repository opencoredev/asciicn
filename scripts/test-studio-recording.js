// Open /studio?source=image in Chromium, then run
// agent-browser eval --stdin < scripts/test-studio-recording.js
const wait = (delay) => scheduler.postTask(() => null, { delay });
const button = (label) =>
  [...document.querySelectorAll("button")].find(
    (item) => item.textContent.trim() === label
  );
const record = () => button("Record .webm").click();
const upload = async (color) => {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  context.fillStyle = color;
  context.fillRect(0, 0, 64, 64);
  const response = await fetch(canvas.toDataURL());
  const blob = await response.blob();
  const files = new DataTransfer();
  files.items.add(new File([blob], "image.png", { type: blob.type }));
  const input = document.querySelector('input[accept="image/*"]');
  input.files = files.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

(async () => {
  const downloads = [];
  const intercept = (event) => {
    if (event.target instanceof HTMLAnchorElement && event.target.download) {
      event.preventDefault();
      downloads.push(event.target.download);
    }
  };
  document.addEventListener("click", intercept, true);
  try {
    const duration = document.querySelector("#studio-record-duration");
    duration.value = "3";
    duration.dispatchEvent(new Event("change", { bubbles: true }));
    await wait(200);
    const failures = [];
    for (const scenario of ["preset", "upload", "unchanged"]) {
      if (scenario === "upload") {
        await upload("red");
        await wait(300);
      }
      record();
      await wait(300);
      if (!button("Cancel")) {
        throw new Error("Recording did not start");
      }
      if (scenario === "preset") {
        document.querySelector('input[type="radio"][value="aldrin"]').click();
      } else if (scenario === "upload") {
        await upload("blue");
      }
      const deadline = performance.now() + 5000;
      while (button("Cancel") && performance.now() < deadline) {
        await wait(100);
      }
      const expected = scenario === "unchanged" ? 1 : 0;
      if (downloads.length !== expected || button("Cancel")) {
        failures.push(`${scenario} produced ${downloads.length} downloads`);
      }
      downloads.length = 0;
    }
    if (failures.length) {
      throw new Error(failures.join(", "));
    }
    return "Only the unchanged recording downloaded";
  } finally {
    document.removeEventListener("click", intercept, true);
  }
})();
