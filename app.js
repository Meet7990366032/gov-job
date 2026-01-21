// State
let currentJobs = [...JOBS_DATA];
const filters = {
    qualifications: [],
    sectors: [],
    age: 40,
    search: ''
};

// DOM Elements
const jobGrid = document.getElementById('jobGrid');
const resultsCount = document.getElementById('resultsCount');
const noResults = document.getElementById('noResults');
const sortSelect = document.getElementById('sortSelect');
const searchInput = document.getElementById('searchInput');
const modal = document.getElementById('jobModal');
const modalBody = document.getElementById('modalBody');
const modalClose = document.querySelector('.modal-close');
const qualificationCheckboxes = document.querySelectorAll('input[name="qualification"]');
const sectorCheckboxes = document.querySelectorAll('input[name="sector"]');
const ageSlider = document.getElementById('ageSlider');
const ageDisplay = document.getElementById('ageDisplay');
const resetBtn = document.getElementById('resetFilters');

// Initialize
function init() {
    renderJobs(currentJobs);
    setupEventListeners();
}

// Event Listeners
function setupEventListeners() {
    // Search
    searchInput.addEventListener('input', (e) => {
        filters.search = e.target.value.toLowerCase();
        applyFilters();
    });

    // Sort
    sortSelect.addEventListener('change', () => {
        applyFilters(); // Re-apply to sort
    });

    // Checkboxes (Delegation not needed as list is static)
    qualificationCheckboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            if (cb.checked) {
                filters.qualifications.push(cb.value);
            } else {
                filters.qualifications = filters.qualifications.filter(v => v !== cb.value);
            }
            applyFilters();
        });
    });

    sectorCheckboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            if (cb.checked) {
                filters.sectors.push(cb.value);
            } else {
                filters.sectors = filters.sectors.filter(v => v !== cb.value);
            }
            applyFilters();
        });
    });

    // Age Slider
    ageSlider.addEventListener('input', (e) => {
        filters.age = parseInt(e.target.value);
        ageDisplay.textContent = filters.age;
        applyFilters();
    });

    // Reset
    resetBtn.addEventListener('click', () => {
        // Reset Logic
        filters.qualifications = [];
        filters.sectors = [];
        filters.age = 40;
        filters.search = '';

        searchInput.value = '';
        ageSlider.value = 40;
        ageDisplay.textContent = 40;
        qualificationCheckboxes.forEach(cb => cb.checked = false);
        sectorCheckboxes.forEach(cb => cb.checked = false);

        applyFilters();
    });

    // Modal
    modalClose.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });
}

// Filtering Logic
function applyFilters() {
    let filtered = JOBS_DATA.filter(job => {
        // Search
        const matchesSearch = job.title.toLowerCase().includes(filters.search) ||
            job.sector.toLowerCase().includes(filters.search);

        // Qualification (OR logic within group: if 10th selected, show 10th jobs. If 10th & 12th, show complex?)
        // Let's do partial match: if any selected qual matches job qual
        // Note: In real life, Graduate jobs implies 12th pass too, but usually people filter for what they ARE.
        // Simplified Logic: If any filter selected, job must match one of them.
        let matchesQual = true;
        if (filters.qualifications.length > 0) {
            // Check if job.qualification is IN the selected list
            // Special handling: If user matches 'Graduate', display Graduate jobs.
            // If user selects '10th', displaying Graduate jobs (which require Grad) is wrong.
            // But if user is Graduate, they can do 10th jobs.
            // The prompt asked for "criteria to graduation".
            // Let's stick to exact match for simplicity or broad match.
            // Let's do: If job.qualification is included in filters.

            // Actually, better logic:
            // The mock data has specific strings: "Graduate", "12th Pass", "10th Pass", "Engineers"
            matchesQual = filters.qualifications.includes(job.qualification);

            // Allow "Graduate" to see "Engineers" jobs? Maybe not.
            // Allow "12th Pass" to see "10th Pass"? Usually yes.
            // For now, strict string matching for clear UI feedback.
        }

        // Sector
        let matchesSector = true;
        if (filters.sectors.length > 0) {
            matchesSector = filters.sectors.includes(job.sector);
        }

        // Age: Job Min < User Age < Job Max
        // Actually, user sets their age? "Up to 40 years".
        // Use case: User is 25. Wants to see jobs where Age Max >= 25 AND Age Min <= 25.
        // Let's interpret slider as "My Age".
        // If slider is 25, show jobs where I am eligible.
        // So Job.AgeMin <= Slider <= Job.AgeMax
        const matchesAge = job.ageMin <= filters.age && job.ageMax >= filters.age;

        return matchesSearch && matchesQual && matchesSector && matchesAge;
    });

    // Sorting
    const sortVal = sortSelect.value;
    if (sortVal === 'date') {
        // Newest posted first
        filtered.sort((a, b) => new Date(b.postedDate) - new Date(a.postedDate));
    } else if (sortVal === 'salary') {
        // Gross approximation based on first number found
        const getSal = (s) => parseInt(s.replace(/[^0-9]/g, '')) || 0;
        filtered.sort((a, b) => getSal(b.salary) - getSal(a.salary));
    }

    renderJobs(filtered);
}

function renderJobs(jobs) {
    resultsCount.textContent = `Found ${jobs.length} Notifications`;

    if (jobs.length === 0) {
        jobGrid.innerHTML = '';
        noResults.classList.remove('hidden');
        return;
    }

    noResults.classList.add('hidden');
    jobGrid.innerHTML = jobs.map(job => {
        // Tag Color mapping class
        const sectorClass = job.sector.toLowerCase().replace(/[^a-z]/g, '');

        return `
        <div class="job-card">
            <div class="job-info">
                <div class="job-header">
                    <span class="tag ${sectorClass}">${job.sector}</span>
                    <span class="tag" style="background:#f3f4f6; color:#374151;">${job.qualification}</span>
                </div>
                <h3 class="job-title">${job.title}</h3>
                <div class="job-meta">
                    <div class="meta-item" title="Vacancies">
                        <i data-lucide="users"></i>
                        <span>${job.vacancies} Posts</span>
                    </div>
                    <div class="meta-item" title="Age Limit">
                        <i data-lucide="calendar-clock"></i>
                        <span>${job.ageMin} - ${job.ageMax} Yrs</span>
                    </div>
                    <div class="meta-item" title="Last Date">
                        <i data-lucide="calendar-off"></i>
                        <span>End: ${job.lastDate}</span>
                    </div>
                </div>
            </div>
            <div class="job-actions">
                <span class="salary-tag">${job.salary.split(' -')[0]}</span>
                <button class="btn-view" onclick="openJob('${job.id}')">View Details</button>
            </div>
        </div>
        `;
    }).join('');

    lucide.createIcons();
}

// Global scope for onclick
window.openJob = function (jobId) {
    const job = JOBS_DATA.find(j => j.id === jobId);
    if (!job) return;

    modalBody.innerHTML = `
        <div style="border-bottom: 1px solid #eee; padding-bottom: 20px; margin-bottom: 20px;">
            <span class="tag ${job.sector.toLowerCase().replace(/[^a-z]/g, '')}" style="margin-bottom: 10px; display:inline-block;">${job.sector}</span>
            <h2 style="font-size: 1.5rem; color: var(--text-main); margin-bottom: 5px;">${job.title}</h2>
            <p style="color: var(--text-muted);">Posted on: ${job.postedDate}</p>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px;">
            <div>
                <h4 style="color: var(--text-muted); font-size: 0.85rem; text-transform: uppercase; margin-bottom: 5px;">Role</h4>
                <p style="font-weight: 600;">${job.postName}</p>
            </div>
             <div>
                <h4 style="color: var(--text-muted); font-size: 0.85rem; text-transform: uppercase; margin-bottom: 5px;">Total Vacancies</h4>
                <p style="font-weight: 600;">${job.vacancies}</p>
            </div>
            <div>
                <h4 style="color: var(--text-muted); font-size: 0.85rem; text-transform: uppercase; margin-bottom: 5px;">Qualification</h4>
                <p style="font-weight: 600;">${job.qualification}</p>
            </div>
            <div>
                <h4 style="color: var(--text-muted); font-size: 0.85rem; text-transform: uppercase; margin-bottom: 5px;">Age Limit</h4>
                <p style="font-weight: 600;">${job.ageMin} to ${job.ageMax} Years</p>
            </div>
             <div>
                <h4 style="color: var(--text-muted); font-size: 0.85rem; text-transform: uppercase; margin-bottom: 5px;">Salary range</h4>
                <p style="font-weight: 600; color: var(--primary);">${job.salary}</p>
            </div>
             <div>
                <h4 style="color: var(--text-muted); font-size: 0.85rem; text-transform: uppercase; margin-bottom: 5px;">Last Date to Apply</h4>
                <p style="font-weight: 600; color: #dc2626;">${job.lastDate}</p>
            </div>
        </div>

        <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
            <h4 style="margin-bottom: 10px;">Description</h4>
            <p style="line-height: 1.6; color: #4b5563;">${job.description}</p>
        </div>

        <div style="text-align: center;">
            <a href="${job.link}" target="_blank" style="background: var(--primary); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; display: inline-block;">Official Notification <i data-lucide="external-link" style="width: 16px; margin-left: 5px; vertical-align: middle;"></i></a>
        </div>
    `;

    modal.classList.add('active');
    lucide.createIcons();
};

init();
