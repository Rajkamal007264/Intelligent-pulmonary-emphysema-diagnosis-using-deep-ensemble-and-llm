const modal = document.querySelector("#analysis-modal");
const fileInput = document.querySelector("#scan-file");
const dropzone = document.querySelector("#dropzone");
const selectedFile = document.querySelector("#selected-file");
const stageButton = document.querySelector("#stage-scan-button");
const uploadError = document.querySelector("#upload-error");
const toast = document.querySelector("#toast");
let toastTimer;
let activeFile = null;

const demoCases = {
  "PI-0248": {
    classification: "Moderate",
    confidence: 78,
    votes: ["Moderate", "Moderate", "Mild"],
    summary:
      "This synthetic example illustrates how an ensemble output could be summarized for clinician review. It is not based on an actual CT scan.",
  },
  "PI-0247": {
    classification: "Mild",
    confidence: 84,
    votes: ["Mild", "Mild", "Mild"],
    summary:
      "Synthetic mild-category example. A connected system could add scan-specific context here for clinician review.",
  },
  "PI-0246": {
    classification: "Low",
    confidence: 91,
    votes: ["Low", "Low", "Low"],
    summary:
      "Synthetic low-category example. This preview is illustrative only and does not represent a clinical finding.",
  },
  "PI-0245": {
    classification: "Elevated",
    confidence: 73,
    votes: ["Elevated", "Moderate", "Elevated"],
    summary:
      "Synthetic elevated-category example. In a connected product, a clinician would review the scan and model output together.",
  },
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3600);
}

function openModal() {
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  document.querySelector(".modal-close").focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
  activeFile = null;
  fileInput.value = "";
  selectedFile.hidden = true;
  dropzone.hidden = false;
  stageButton.disabled = true;
  uploadError.hidden = true;
  document.querySelector("#new-analysis-button").focus();
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function selectFile(file) {
  uploadError.hidden = true;
  if (!file) return;

  const allowedExtension = /\.(dcm|dicom|nii|gz|zip|png|jpe?g|webp)$/i.test(file.name);
  if (!allowedExtension) {
    uploadError.textContent = "Choose a DICOM, NIfTI, ZIP, or image file.";
    uploadError.hidden = false;
    return;
  }

  activeFile = file;
  document.querySelector("#file-name").textContent = file.name;
  document.querySelector("#file-size").textContent = `${formatFileSize(file.size)} · stored in this browser`;
  selectedFile.hidden = false;
  dropzone.hidden = true;
  stageButton.disabled = false;
}

function updateReport(caseId) {
  const report = demoCases[caseId];
  if (!report) return;

  document.querySelector("#report-case-id").textContent = caseId;
  document.querySelector("#report-classification").innerHTML =
    `${report.classification} <small>demo</small>`;
  document.querySelector("#report-confidence").innerHTML =
    `${report.confidence}<small>%</small>`;
  document.querySelector("#confidence-ring").style.setProperty("--confidence", report.confidence);
  document.querySelector("#vote-densenet").textContent = report.votes[0];
  document.querySelector("#vote-resnet").textContent = report.votes[1];
  document.querySelector("#vote-efficientnet").textContent = report.votes[2];
  document.querySelector("#report-summary").textContent = report.summary;
}

function selectCase(row) {
  document.querySelectorAll(".case-row").forEach((item) => item.classList.remove("selected"));
  row.classList.add("selected");
  updateReport(row.dataset.case);
}

document.querySelectorAll("#new-analysis-button, #new-analysis-nav, #hero-upload-button").forEach((button) => {
  button.addEventListener("click", openModal);
});

document.querySelectorAll(".modal-close, .modal-cancel").forEach((button) => {
  button.addEventListener("click", closeModal);
});

modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#case-search").focus();
  }
});

fileInput.addEventListener("change", (event) => selectFile(event.target.files[0]));
document.querySelector("#remove-file").addEventListener("click", () => {
  activeFile = null;
  fileInput.value = "";
  selectedFile.hidden = true;
  dropzone.hidden = false;
  stageButton.disabled = true;
  uploadError.hidden = true;
});

["dragenter", "dragover"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("drag-over");
  });
});
["dragleave", "drop"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("drag-over");
  });
});
dropzone.addEventListener("drop", (event) => selectFile(event.dataTransfer.files[0]));

stageButton.addEventListener("click", () => {
  if (!activeFile) return;
  const stagedName = activeFile.name;
  closeModal();
  showToast(`${stagedName} is staged locally. Connect the inference API to run the ensemble and LLM.`);
});

document.querySelectorAll(".case-row").forEach((row) => {
  row.addEventListener("click", (event) => {
    if (event.target.closest(".row-more")) {
      showToast("Case actions are not available in this prototype.");
      return;
    }
    selectCase(row);
  });
  row.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectCase(row);
    }
  });
});

document.querySelector("#case-search").addEventListener("input", (event) => {
  const query = event.target.value.trim().toLowerCase();
  const rows = [...document.querySelectorAll(".case-row")];
  let visibleRows = 0;

  rows.forEach((row) => {
    const matches = row.textContent.toLowerCase().includes(query);
    row.hidden = !matches;
    if (matches) visibleRows += 1;
  });

  document.querySelector("#empty-search").hidden = visibleRows > 0;
});

document.querySelector("#view-all-button").addEventListener("click", () => {
  showToast("The case library will be available when connected to your data source.");
});
document.querySelector("#report-details-button").addEventListener("click", () => {
  showToast("This is an illustrative report preview, not a model-generated clinical result.");
});
document.querySelector(".notification-button").addEventListener("click", () => {
  showToast("You’re all caught up.");
});
document.querySelector(".notice-dismiss").addEventListener("click", (event) => {
  event.currentTarget.closest(".prototype-notice").remove();
});

