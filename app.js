/**
 * Lifeline Sync - Blood Donor Registry & Availability Search
 * Core JavaScript Logic
 * SIH 2026 Practical Assessment (Easy Level)
 */

// 1. Mock Current Date matching the assessment context
const CURRENT_DATE = new Date("2026-07-24");

// 2. State Variables
let donorsData = [];
let filteredDonors = [];
let activeCardElement = null; // To restore focus after modal closes

// 3. DOM Elements
const searchInput = document.getElementById("search-input");
const clearSearchBtn = document.getElementById("clear-search-btn");
const bloodGroupFilter = document.getElementById("blood-group-filter");
const eligibilityFilter = document.getElementById("eligibility-filter");
const resultsCountText = document.getElementById("results-count-text");
const resetFiltersBtn = document.getElementById("reset-filters-btn");

const loadingState = document.getElementById("loading-state");
const errorState = document.getElementById("error-state");
const errorMessage = document.getElementById("error-message");
const retryBtn = document.getElementById("retry-btn");
const noResultsState = document.getElementById("no-results-state");
const donorsGrid = document.getElementById("donors-grid");

const statTotalDonors = document.getElementById("stat-total-donors");
const statEligibleDonors = document.getElementById("stat-eligible-donors");

const detailModal = document.getElementById("detail-modal");
const closeModalBtn = document.getElementById("close-modal-btn");
const modalContentArea = document.getElementById("modal-content-area");

// 4. Initial Setup and Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  fetchDonorData();

  // Search & Filter Events
  searchInput.addEventListener("input", handleSearchAndFilters);
  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearSearchBtn.style.display = "none";
    handleSearchAndFilters();
    searchInput.focus();
  });
  bloodGroupFilter.addEventListener("change", handleSearchAndFilters);
  eligibilityFilter.addEventListener("change", handleSearchAndFilters);
  
  // Reset button event
  resetFiltersBtn.addEventListener("click", resetAllFilters);

  // Retry loading event
  retryBtn.addEventListener("click", fetchDonorData);

  // Modal Close Events
  closeModalBtn.addEventListener("click", closeModal);
  detailModal.addEventListener("click", (e) => {
    if (e.target === detailModal) closeModal();
  });
  
  // Accessibility: Keyboard Navigation
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && detailModal.classList.contains("active")) {
      closeModal();
    }
  });
});

// 5. Fetch Donor Data from JSON
async function fetchDonorData() {
  showState("loading");
  
  // Simulate network latency (500ms) for premium feel
  await new Promise(resolve => setTimeout(resolve, 500));

  try {
    const response = await fetch("donors.json");
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    
    // Validate that it is an array
    if (!Array.isArray(data)) {
      throw new Error("Invalid data format received from server.");
    }

    donorsData = data;
    
    // Calculate global stats
    updateGlobalStats();
    
    // Render
    handleSearchAndFilters();
  } catch (error) {
    console.error("Failed to load donor database:", error);
    errorMessage.textContent = `Unable to fetch donor registry: ${error.message}. Please click 'Try Again' to reconnect.`;
    showState("error");
  }
}

// 6. UI State Controller
function showState(state) {
  loadingState.style.display = state === "loading" ? "flex" : "none";
  errorState.style.display = state === "error" ? "flex" : "none";
  noResultsState.style.display = state === "no-results" ? "flex" : "none";
  donorsGrid.style.display = state === "grid" ? "grid" : "none";
}

// 7. Update Stats Counters (Pills in Header)
function updateGlobalStats() {
  statTotalDonors.textContent = donorsData.length;
  
  // Count eligible donors dynamically using CURRENT_DATE comparison
  const eligibleCount = donorsData.filter(donor => {
    const calc = getEligibilityInfo(donor.last_donation_date);
    return calc.isEligible;
  }).length;
  
  statEligibleDonors.textContent = eligibleCount;
}

// 8. Eligibility & Date Calculator
function getEligibilityInfo(lastDonationDateStr) {
  // If date is null or blank, donor has never donated, hence eligible
  if (!lastDonationDateStr) {
    return {
      daysSince: null,
      isEligible: true,
      daysRemaining: 0,
      nextEligibleDateStr: null
    };
  }

  const lastDonationDate = new Date(lastDonationDateStr);
  
  // Safety check for invalid date string
  if (isNaN(lastDonationDate.getTime())) {
    return {
      daysSince: null,
      isEligible: true,
      daysRemaining: 0,
      nextEligibleDateStr: null
    };
  }

  // Calculate difference in milliseconds
  const diffTime = CURRENT_DATE.getTime() - lastDonationDate.getTime();
  
  // Convert milliseconds to days (round down)
  const daysSince = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  // Whole blood donation gap is minimum 90 days
  const isEligible = daysSince >= 90;
  
  const daysRemaining = isEligible ? 0 : 90 - daysSince;
  
  // Calculate exact date when donor becomes eligible again
  let nextEligibleDateStr = null;
  if (!isEligible) {
    const nextDate = new Date(lastDonationDate);
    nextDate.setDate(lastDonationDate.getDate() + 90);
    nextEligibleDateStr = nextDate.toISOString().split('T')[0];
  }

  return {
    daysSince,
    isEligible,
    daysRemaining,
    nextEligibleDateStr
  };
}

// 9. Search & Filters Coordinator
function handleSearchAndFilters() {
  const query = searchInput.value.toLowerCase().trim();
  const selectedGroup = bloodGroupFilter.value;
  const showEligibleOnly = eligibilityFilter.checked;

  // Show/Hide search clear button
  clearSearchBtn.style.display = query.length > 0 ? "block" : "none";

  // Perform search and filter filtering
  filteredDonors = donorsData.filter(donor => {
    // Check if the record is mostly empty/blank (Awkward test case D040)
    const isBlankRecord = !donor.name && !donor.blood_group && !donor.area && !donor.contact;
    
    // 1. Text Search matching name or area
    let nameMatch = false;
    let areaMatch = false;
    
    if (isBlankRecord) {
      // Incomplete record has empty strings. Match if search query is "incomplete" or empty
      nameMatch = "incomplete".includes(query) || "blank".includes(query) || "placeholder".includes(query);
    } else {
      nameMatch = donor.name ? donor.name.toLowerCase().includes(query) : false;
      areaMatch = donor.area ? donor.area.toLowerCase().includes(query) : false;
    }
    
    const searchMatch = query === "" || nameMatch || areaMatch || donor.donor_id.toLowerCase().includes(query);

    // 2. Blood Group filter
    const bloodMatch = selectedGroup === "ALL" || donor.blood_group === selectedGroup;

    // 3. Eligibility filter (calculated dynamically)
    const eligibilityInfo = getEligibilityInfo(donor.last_donation_date);
    const eligibleMatch = !showEligibleOnly || eligibilityInfo.isEligible;

    return searchMatch && bloodMatch && eligibleMatch;
  });

  // Show Reset Filter button if filter parameters are active
  if (query !== "" || selectedGroup !== "ALL" || showEligibleOnly) {
    resetFiltersBtn.style.display = "inline-block";
  } else {
    resetFiltersBtn.style.display = "none";
  }

  // Update Counters & View States
  updateResultsCountView();
}

// 10. Update Results Counter and Switch Grid/No Results State
function updateResultsCountView() {
  const totalCount = donorsData.length;
  const shownCount = filteredDonors.length;

  if (shownCount === 0) {
    resultsCountText.textContent = `Showing 0 of ${totalCount} donors`;
    showState("no-results");
  } else {
    resultsCountText.textContent = `Showing ${shownCount} of ${totalCount} donors`;
    renderDonorsGrid();
    showState("grid");
  }
}

// 11. Reset All Filters
function resetAllFilters() {
  searchInput.value = "";
  clearSearchBtn.style.display = "none";
  bloodGroupFilter.value = "ALL";
  eligibilityFilter.checked = false;
  handleSearchAndFilters();
  searchInput.focus();
}

// 12. Render Donors Grid
function renderDonorsGrid() {
  donorsGrid.innerHTML = "";

  filteredDonors.forEach(donor => {
    const isBlankRecord = !donor.name && !donor.blood_group && !donor.area && !donor.contact;
    const eligibilityInfo = getEligibilityInfo(donor.last_donation_date);

    // Create card element
    const card = document.createElement("div");
    card.className = "donor-card";
    if (isBlankRecord) {
      card.classList.add("incomplete-record");
    }
    
    // Enable keyboard focus for accessibility
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View details of donor ${donor.name || 'Incomplete Record'} (ID ${donor.donor_id})`);

    // Handle blood group display badge
    const bloodBadgeHTML = donor.blood_group 
      ? `<div class="blood-badge">${donor.blood_group}</div>`
      : `<div class="blood-badge missing-group"><i class="fa-solid fa-question"></i></div>`;

    // Handle eligibility badge
    let eligibilityBadgeHTML = "";
    if (eligibilityInfo.isEligible) {
      eligibilityBadgeHTML = `
        <div class="eligibility-badge eligible">
          <i class="fa-solid fa-circle-check"></i> Eligible
        </div>`;
    } else {
      eligibilityBadgeHTML = `
        <div class="eligibility-badge not-eligible">
          <i class="fa-solid fa-clock"></i> ${eligibilityInfo.daysRemaining}d Left
        </div>`;
    }

    // Grid item template
    card.innerHTML = `
      <div class="donor-card-header">
        <div class="donor-name-area">
          <h3 class="donor-card-name ${isBlankRecord ? 'placeholder-name' : ''}">
            ${donor.name || 'Incomplete Record'}
          </h3>
          <span class="donor-card-area">
            <i class="fa-solid fa-location-dot"></i>
            ${donor.area || 'No location provided'}
          </span>
        </div>
        ${bloodBadgeHTML}
      </div>
      
      ${eligibilityBadgeHTML}
      
      <div class="donor-card-footer">
        <span class="donor-id-label">ID: <strong>${donor.donor_id}</strong></span>
        <div class="total-donations-label">
          Donations: <span>${donor.total_donations !== null ? donor.total_donations : '0'}</span>
        </div>
      </div>
    `;

    // Click & Keyboard (Enter/Space) Event bindings
    card.addEventListener("click", () => openModal(donor, card));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal(donor, card);
      }
    });

    donorsGrid.appendChild(card);
  });
}

// 13. Modal Functions
function openModal(donor, triggerCard) {
  activeCardElement = triggerCard;
  
  const isBlankRecord = !donor.name && !donor.blood_group && !donor.area && !donor.contact;
  const eligibilityInfo = getEligibilityInfo(donor.last_donation_date);

  // Generate dynamic banner at the top of modal
  let heroBannerHTML = "";
  if (eligibilityInfo.daysSince === null) {
    heroBannerHTML = `
      <div class="modal-hero-eligibility eligible">
        <span class="hero-days-title">Days Since Last Donation</span>
        <span class="hero-days-value">Never Donated</span>
        <span class="hero-eligibility-status">
          <i class="fa-solid fa-circle-check"></i> Eligible to Donate
        </span>
      </div>`;
  } else if (eligibilityInfo.isEligible) {
    heroBannerHTML = `
      <div class="modal-hero-eligibility eligible">
        <span class="hero-days-title">Days Since Last Donation</span>
        <span class="hero-days-value">${eligibilityInfo.daysSince} Days Ago</span>
        <span class="hero-eligibility-status">
          <i class="fa-solid fa-circle-check"></i> Eligible to Donate
        </span>
      </div>`;
  } else {
    heroBannerHTML = `
      <div class="modal-hero-eligibility not-eligible">
        <span class="hero-days-title">Days Since Last Donation</span>
        <span class="hero-days-value">${eligibilityInfo.daysSince} Days Ago</span>
        <span class="hero-eligibility-status">
          <i class="fa-solid fa-circle-exclamation"></i> Not Eligible (${eligibilityInfo.daysRemaining} days remaining)
        </span>
      </div>`;
  }

  // Format date display
  const lastDonationDateFormatted = donor.last_donation_date
    ? new Date(donor.last_donation_date).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric'
      })
    : "Never donated";

  // Build the details content
  let bodyHTML = `
    <!-- Top derived figures (Task 3 Requirement) -->
    ${heroBannerHTML}

    <!-- Identity -->
    <div class="modal-identity">
      <div class="modal-name-group">
        <h2 class="modal-donor-name ${isBlankRecord ? 'placeholder-name' : ''}">
          ${donor.name || 'Incomplete Record'}
        </h2>
        <div class="modal-donor-id">DONOR ID: ${donor.donor_id}</div>
      </div>
      <div class="blood-badge ${!donor.blood_group ? 'missing-group' : ''}">
        ${donor.blood_group || '<i class="fa-solid fa-question"></i>'}
      </div>
    </div>

    <!-- Detail Rows -->
    <div class="modal-details-grid">
      <div class="detail-row">
        <div class="detail-row-icon"><i class="fa-solid fa-location-dot"></i></div>
        <div class="detail-row-content">
          <div class="detail-row-label">Area / Locality</div>
          <div class="detail-row-value ${!donor.area ? 'blank-value' : ''}">
            ${donor.area || 'Not provided'}
          </div>
        </div>
      </div>

      <div class="detail-row">
        <div class="detail-row-icon"><i class="fa-solid fa-phone"></i></div>
        <div class="detail-row-content">
          <div class="detail-row-label">Contact Number</div>
          <div class="detail-row-value ${!donor.contact ? 'blank-value' : ''}">
            ${donor.contact 
              ? `<a href="tel:${donor.contact.replace(/\s+/g, '')}">${donor.contact}</a>` 
              : 'Not provided'}
          </div>
        </div>
      </div>

      <div class="detail-row">
        <div class="detail-row-icon"><i class="fa-solid fa-hand-holding-droplet"></i></div>
        <div class="detail-row-content">
          <div class="detail-row-label">Total Donations</div>
          <div class="detail-row-value">
            ${donor.total_donations !== null ? `${donor.total_donations} times` : '0 times'}
          </div>
        </div>
      </div>

      <div class="detail-row">
        <div class="detail-row-icon"><i class="fa-solid fa-calendar-days"></i></div>
        <div class="detail-row-content">
          <div class="detail-row-label">Last Donation Date</div>
          <div class="detail-row-value">
            ${lastDonationDateFormatted}
            ${!eligibilityInfo.isEligible && eligibilityInfo.nextEligibleDateStr 
              ? `<br><small style="color: var(--color-warning); font-weight: 500;">
                  Next eligible on: ${new Date(eligibilityInfo.nextEligibleDateStr).toLocaleDateString('en-IN', {
                    day: '2-digit', month: 'short', year: 'numeric'
                  })}
                 </small>` 
              : ''}
          </div>
        </div>
      </div>
    </div>
  `;

  // Append empty state explanation notice if record lacks details (D040)
  if (isBlankRecord) {
    bodyHTML += `
      <div class="incomplete-notice">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <div>
          <strong>Empty Record Notice</strong><br>
          This record contains empty or placeholder entries for safety testing. Hospital staff should contact the system administrator to fill in missing fields.
        </div>
      </div>`;
  }

  // Inject content and show modal
  modalContentArea.innerHTML = bodyHTML;
  detailModal.classList.add("active");
  detailModal.setAttribute("aria-hidden", "false");
  
  // Set accessibility focus
  closeModalBtn.focus();
}

function closeModal() {
  detailModal.classList.remove("active");
  detailModal.setAttribute("aria-hidden", "true");
  
  // Restore focus to the card that opened the modal (A11y best practice)
  if (activeCardElement) {
    activeCardElement.focus();
  }
}
