'use strict';

const api = window.KWApi;
const loginPanel = document.querySelector('[data-admin-login]');
const loginForm = document.querySelector('[data-admin-login-form]');
const loginMessage = document.querySelector('[data-admin-login-message]');
const adminApp = document.querySelector('[data-admin-app]');
const logoutButton = document.querySelector('[data-admin-logout]');
const exportButton = document.querySelector('[data-export-records]');
const searchInput = document.querySelector('[data-search]');
const statusFilter = document.querySelector('[data-status-filter]');
const tableBody = document.querySelector('[data-table-body]');
const addRecordButton = document.querySelector('[data-add-record]');
const recordModal = document.querySelector('[data-record-modal]');
const recordForm = document.querySelector('[data-record-form]');
const recordIdInput = document.querySelector('[data-record-id]');
const formTitle = document.querySelector('#record-form-title');
const closeButtons = document.querySelectorAll('[data-close-modal]');
const submissionsBody = document.querySelector('[data-submissions-body]');
const submissionFilter = document.querySelector('[data-submission-filter-select]');
const submissionCount = document.querySelector('[data-submission-count]');
const submissionsMessage = document.querySelector('[data-submissions-message]');
const galleryApi = window.KWGallery;
const galleryManagerGrid = document.querySelector('[data-gallery-manager-grid]');
const galleryMessage = document.querySelector('[data-gallery-message]');
const galleryModal = document.querySelector('[data-gallery-modal]');
const galleryForm = document.querySelector('[data-gallery-form]');
const galleryAddButton = document.querySelector('[data-add-gallery-item]');
const galleryCloseButtons = document.querySelectorAll('[data-close-gallery-modal]');
const galleryFormError = document.querySelector('[data-gallery-form-error]');
const galleryFormTitle = document.querySelector('#gallery-form-title');
const founderMediaApi = window.KWFounderMedia;
const founderMediaForm = document.querySelector('[data-founder-media-form]');
const founderMediaGrid = document.querySelector('[data-founder-media-grid]');
const founderMediaMessage = document.querySelector('[data-founder-media-message]');

let records = [];
let submissions = [];
let galleryItems = [];
let founderMediaItems = [];

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function showMessage(element, message, isError = false) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('is-error', isError);
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-GH', {
        style: 'currency',
        currency: 'GHS',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

function getStatusClass(status) {
    return ({
        Accepted: 'success',
        Active: 'success',
        Interview: 'pending',
        Application: 'review',
        Pending: 'warning'
    })[status] || 'pending';
}

function renderRecords() {
    if (!tableBody) return;
    const term = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const filter = statusFilter ? statusFilter.value : 'all';
    const filteredRecords = records.filter((record) => {
        const matchesStatus = filter === 'all' || record.status === filter;
        const matchesText = !term || [record.name, record.program, record.owner, record.status]
            .join(' ').toLowerCase().includes(term);
        return matchesStatus && matchesText;
    });

    if (!filteredRecords.length) {
        tableBody.innerHTML = '<tr><td colspan="6" class="empty-state">No student records match your search.</td></tr>';
        return;
    }

    tableBody.innerHTML = filteredRecords.map((record) => `
        <tr>
            <td>${escapeHtml(record.name)}</td>
            <td>${escapeHtml(record.program)}</td>
            <td><span class="tag ${getStatusClass(record.status)}">${escapeHtml(record.status)}</span></td>
            <td>${formatCurrency(record.fee)}</td>
            <td>${escapeHtml(record.owner)}</td>
            <td><div class="table-actions">
                <button class="table-action edit" type="button" data-action="edit" data-id="${escapeHtml(record.id)}">Edit</button>
                <button class="table-action delete" type="button" data-action="delete" data-id="${escapeHtml(record.id)}">Delete</button>
            </div></td>
        </tr>
    `).join('');
}

function submissionTypeLabel(type) {
    return ({
        message: 'Message',
        donation: 'Donation request',
        zakat: 'Zakat request',
        qurbani: 'Eid Sacrifice request',
        admission: 'Admission'
    })[type] || 'Website request';
}

function submissionName(submission) {
    const data = submission.data || {};
    return data.contactName || data.donorName || data.zakatName || data.qurbaniName
        || [data.firstName, data.lastName].filter(Boolean).join(' ')
        || data.parentName || 'Website visitor';
}

function submissionContact(submission) {
    const data = submission.data || {};
    const email = data.contactEmail || data.donorEmail || data.zakatEmail || data.qurbaniEmail || data.email || '';
    const phone = data.contactPhone || data.donorPhone || data.zakatPhone || data.qurbaniPhone || data.phone || '';
    return [email, phone].filter(Boolean).join(' · ') || 'No contact provided';
}

function submissionSummary(submission) {
    const data = submission.data || {};
    if (submission.type === 'message') return data.contactSubject || 'General inquiry';
    if (submission.type === 'admission') return data.programme || 'Admission application';
    if (submission.type === 'qurbani') {
        return `${data.quantity || 1} × ${data.animalType || 'Animal'} · ${formatCurrency(Number(data.amount) || 0)}`;
    }
    if (submission.type === 'zakat') {
        return `${data.zakatType || 'Zakat'} · ${formatCurrency(Number(data.zakatAmount) || 0)}`;
    }
    if (submission.type === 'donation') {
        return `${data.donationType || 'Donation'} · ${formatCurrency(Number(data.amount) || 0)}`;
    }
    return 'Website submission';
}

function renderSubmissionDetails(data) {
    const entries = Object.entries(data || {}).filter(([, value]) => value !== '' && value !== null && value !== undefined);
    if (!entries.length) return '<p>No additional details.</p>';
    return `<dl class="submission-details">${entries.map(([key, value]) => `
        <div><dt>${escapeHtml(key.replace(/([A-Z])/g, ' $1'))}</dt><dd>${escapeHtml(value === 'on' ? 'Yes' : value)}</dd></div>
    `).join('')}</dl>`;
}

function matchesSubmissionFilter(type, filter) {
    if (filter === 'all') return true;
    if (filter === 'donations') return type === 'donation' || type === 'zakat';
    if (filter === 'finance') return type === 'donation' || type === 'zakat' || type === 'qurbani';
    return type === filter;
}

function renderSubmissions() {
    if (!submissionsBody) return;
    const term = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const filter = submissionFilter ? submissionFilter.value : 'all';
    const visible = submissions.filter((submission) => {
        const text = [
            submissionTypeLabel(submission.type), submissionName(submission), submissionContact(submission),
            submissionSummary(submission), JSON.stringify(submission.data || {})
        ].join(' ').toLowerCase();
        return matchesSubmissionFilter(submission.type, filter) && (!term || text.includes(term));
    });
    const newCount = submissions.filter((submission) => submission.status === 'New').length;
    if (submissionCount) submissionCount.textContent = `${submissions.length} submissions · ${newCount} new`;
    if (!visible.length) {
        submissionsBody.innerHTML = '<tr><td colspan="6" class="empty-state">No website submissions match your search.</td></tr>';
        return;
    }

    submissionsBody.innerHTML = visible.map((submission) => {
        const detailsId = `submission-details-${escapeHtml(submission.id)}`;
        const date = new Date(submission.submittedAt);
        const dateLabel = Number.isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
        const isNew = submission.status === 'New';
        const status = isNew ? 'New' : 'Reviewed';
        return `
            <tr>
                <td><span class="tag ${isNew ? 'warning' : 'success'}">${escapeHtml(submissionTypeLabel(submission.type))}</span></td>
                <td><strong>${escapeHtml(submissionName(submission))}</strong><small class="submission-contact">${escapeHtml(submissionContact(submission))}</small></td>
                <td>${escapeHtml(submissionSummary(submission))}</td>
                <td>${escapeHtml(dateLabel)}</td>
                <td><span class="tag ${isNew ? 'warning' : 'success'}">${status}</span></td>
                <td><div class="table-actions">
                    <button class="table-action edit" type="button" data-submission-action="details" data-id="${escapeHtml(submission.id)}" aria-expanded="false" aria-controls="${detailsId}">Details</button>
                    <button class="table-action" type="button" data-submission-action="toggle-status" data-id="${escapeHtml(submission.id)}">${isNew ? 'Review' : 'Mark new'}</button>
                    <button class="table-action delete" type="button" data-submission-action="delete" data-id="${escapeHtml(submission.id)}">Delete</button>
                </div></td>
            </tr>
            <tr id="${detailsId}" class="submission-details-row" hidden><td colspan="6">${renderSubmissionDetails(submission.data)}</td></tr>
        `;
    }).join('');
}

async function loadDashboard() {
    const results = await Promise.allSettled([
        api.get('/records'),
        api.get('/submissions'),
        galleryApi.loadItems(),
        founderMediaApi.getAll()
    ]);

    const [recordResult, submissionResult, galleryResult, mediaResult] = results;
    if (recordResult.status === 'fulfilled') {
        records = recordResult.value.items;
        renderRecords();
    } else {
        showMessage(submissionsMessage, `Student records could not be loaded: ${recordResult.reason.message}`, true);
    }
    if (submissionResult.status === 'fulfilled') {
        submissions = submissionResult.value.items;
        renderSubmissions();
    } else {
        showMessage(submissionsMessage, `Website submissions could not be loaded: ${submissionResult.reason.message}`, true);
    }
    if (galleryResult.status === 'fulfilled') {
        galleryItems = galleryResult.value;
        renderGalleryManager();
    } else {
        setGalleryMessage(`Gallery could not be loaded: ${galleryResult.reason.message}`, true);
    }
    if (mediaResult.status === 'fulfilled') {
        founderMediaItems = mediaResult.value;
        renderFounderMedia();
    } else {
        setFounderMediaMessage(`Founder media could not be loaded: ${mediaResult.reason.message}`, true);
    }
}

function setAuthenticated(authenticated) {
    loginPanel.hidden = authenticated;
    adminApp.hidden = !authenticated;
}

async function initializeAdmin() {
    try {
        await api.get('/auth/session');
        setAuthenticated(true);
        await loadDashboard();
    } catch (error) {
        setAuthenticated(false);
        if (!error.message.includes('sign in') && !error.message.includes('session has expired')) {
            showMessage(loginMessage, `Could not connect to the backend: ${error.message}`, true);
        }
    }
}

if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const button = loginForm.querySelector('[type="submit"]');
        button.disabled = true;
        showMessage(loginMessage, '');
        const formData = new FormData(loginForm);
        try {
            await api.post('/auth/login', {
                email: formData.get('email'),
                password: formData.get('password')
            });
            loginForm.reset();
            setAuthenticated(true);
            await loadDashboard();
        } catch (error) {
            showMessage(loginMessage, error.message, true);
        } finally {
            button.disabled = false;
        }
    });
}

if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        try {
            await api.post('/auth/logout', {});
            setAuthenticated(false);
        } catch (error) {
            showMessage(submissionsMessage, `Could not sign out: ${error.message}`, true);
        }
    });
}

function closeRecordModal() {
    recordModal.classList.remove('is-open');
    recordModal.setAttribute('aria-hidden', 'true');
    recordForm.reset();
    recordIdInput.value = '';
    formTitle.textContent = 'Manage applicant';
}

function openRecordModal(record = null) {
    const nameField = recordForm.querySelector('[name="name"]');
    recordForm.reset();
    recordIdInput.value = record ? record.id : '';
    formTitle.textContent = record ? 'Edit applicant' : 'Add new applicant';
    if (record) {
        recordForm.querySelector('[name="program"]').value = record.program;
        recordForm.querySelector('[name="status"]').value = record.status;
        recordForm.querySelector('[name="fee"]').value = record.fee;
        recordForm.querySelector('[name="owner"]').value = record.owner;
        nameField.value = record.name;
    }
    recordModal.classList.add('is-open');
    recordModal.setAttribute('aria-hidden', 'false');
    nameField.focus();
}

function recordPayload(form) {
    const formData = new FormData(form);
    return {
        name: String(formData.get('name') || '').trim(),
        program: String(formData.get('program') || '').trim(),
        status: String(formData.get('status') || 'Pending').trim(),
        fee: Number(formData.get('fee')),
        owner: String(formData.get('owner') || '').trim()
    };
}

if (recordForm) {
    recordForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const payload = recordPayload(recordForm);
        const id = recordIdInput.value;
        const button = recordForm.querySelector('[type="submit"]');
        button.disabled = true;
        try {
            await (id ? api.put(`/records/${encodeURIComponent(id)}`, payload) : api.post('/records', payload));
            const result = await api.get('/records');
            records = result.items;
            renderRecords();
            closeRecordModal();
        } catch (error) {
            showMessage(submissionsMessage, `Student record was not saved: ${error.message}`, true);
        } finally {
            button.disabled = false;
        }
    });
}

if (addRecordButton) addRecordButton.addEventListener('click', () => openRecordModal());
closeButtons.forEach((button) => button.addEventListener('click', closeRecordModal));

if (tableBody) {
    tableBody.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const record = records.find((item) => item.id === button.dataset.id);
        if (!record) return;
        if (button.dataset.action === 'edit') {
            openRecordModal(record);
            return;
        }
        if (!window.confirm(`Delete ${record.name} from the applicant list?`)) return;
        try {
            await api.delete(`/records/${encodeURIComponent(record.id)}`);
            records = records.filter((item) => item.id !== record.id);
            renderRecords();
        } catch (error) {
            showMessage(submissionsMessage, `Student record could not be deleted: ${error.message}`, true);
        }
    });
}

if (exportButton) {
    exportButton.addEventListener('click', () => {
        const rows = [
            ['Name', 'Program', 'Status', 'Fee', 'Owner'],
            ...records.map((record) => [record.name, record.program, record.status, record.fee, record.owner])
        ];
        const csv = rows.map((row) => row.map((value) => {
            const safeValue = /^[\s]*[=+\-@]/.test(String(value)) ? `'${value}` : value;
            return `"${String(safeValue).replace(/"/g, '""')}"`;
        }).join(',')).join('\r\n');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'student-records.csv';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
}

function setGalleryMessage(message, isError = false) {
    showMessage(galleryMessage, message, isError);
}

function renderGalleryManager() {
    if (!galleryManagerGrid) return;
    if (!galleryItems.length) {
        galleryManagerGrid.innerHTML = '<p class="gallery-manager__empty">Your gallery is empty. Add an image to start building it.</p>';
        return;
    }
    galleryManagerGrid.innerHTML = galleryItems.map((item) => {
        const preview = galleryApi.isSafeImageSource(item.image)
            ? `<img src="${galleryApi.escapeHtml(item.image)}" alt="">`
            : galleryApi.escapeHtml(item.icon || '✦');
        return `<article class="gallery-admin-card">
            <div class="gallery-admin-card__image">${preview}</div>
            <div class="gallery-admin-card__content">
                <h3 class="gallery-admin-card__title">${galleryApi.escapeHtml(item.title)}</h3>
                <span class="gallery-admin-card__category">${galleryApi.escapeHtml(galleryApi.categories[item.category] || 'Gallery')}</span>
                <div class="gallery-admin-card__actions">
                    <button class="table-action edit" type="button" data-gallery-action="edit" data-id="${galleryApi.escapeHtml(item.id)}">Edit</button>
                    <button class="table-action delete" type="button" data-gallery-action="delete" data-id="${galleryApi.escapeHtml(item.id)}">Delete</button>
                </div>
            </div>
        </article>`;
    }).join('');
}

function openGalleryModal(item = null) {
    galleryForm.reset();
    galleryFormError.textContent = '';
    galleryForm.querySelector('[name="id"]').value = item ? item.id : '';
    galleryForm.querySelector('[name="currentImage"]').value = item ? item.image || '' : '';
    galleryForm.querySelector('[name="title"]').value = item ? item.title : '';
    galleryForm.querySelector('[name="category"]').value = item ? item.category : 'campus';
    galleryForm.querySelector('[name="icon"]').value = item ? item.icon || '✦' : '✦';
    galleryForm.querySelector('[name="imageUrl"]').value = item && item.image && !item.image.startsWith('data:')
        ? item.image : '';
    galleryFormTitle.textContent = item ? 'Edit gallery item' : 'Add gallery image';
    galleryModal.classList.add('is-open');
    galleryModal.setAttribute('aria-hidden', 'false');
    galleryForm.querySelector('[name="title"]').focus();
}

function closeGalleryModal() {
    galleryModal.classList.remove('is-open');
    galleryModal.setAttribute('aria-hidden', 'true');
    galleryForm.reset();
    galleryFormError.textContent = '';
}

function resizeGalleryImage(file) {
    return new Promise((resolve, reject) => {
        if (!file.type.startsWith('image/') || file.size > 4 * 1024 * 1024) {
            reject(new Error('Choose an image smaller than 4 MB.'));
            return;
        }
        const objectUrl = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            const scale = Math.min(1, 1440 / Math.max(image.naturalWidth, image.naturalHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
            const context = canvas.getContext('2d');
            if (!context) {
                URL.revokeObjectURL(objectUrl);
                reject(new Error('This image could not be resized.'));
                return;
            }
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(objectUrl);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        image.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('This image could not be opened. Try another file.'));
        };
        image.src = objectUrl;
    });
}

if (galleryForm) {
    galleryForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        galleryFormError.textContent = '';
        const formData = new FormData(galleryForm);
        const id = String(formData.get('id') || '');
        const imageFile = galleryForm.querySelector('[name="imageFile"]').files[0];
        let image = String(formData.get('currentImage') || '');
        try {
            if (formData.has('removeImage')) image = '';
            else if (imageFile) image = await resizeGalleryImage(imageFile);
            else if (formData.get('imageUrl')) image = String(formData.get('imageUrl')).trim();
            if (image && !galleryApi.isSafeImageSource(image)) {
                throw new Error('Use an HTTP or HTTPS image URL, or upload an image file.');
            }
            const item = {
                title: String(formData.get('title') || '').trim(),
                category: String(formData.get('category') || ''),
                icon: String(formData.get('icon') || '✦').trim() || '✦',
                image
            };
            const result = id
                ? await api.put(`/gallery/${encodeURIComponent(id)}`, item)
                : await api.post('/gallery', item);
            if (id) galleryItems = galleryItems.map((entry) => entry.id === id ? result.item : entry);
            else galleryItems.unshift(result.item);
            renderGalleryManager();
            setGalleryMessage(`${item.title} saved. It will appear on the public gallery page.`);
            closeGalleryModal();
            if (galleryApi) await galleryApi.renderPublicGallery();
        } catch (error) {
            galleryFormError.textContent = error.message || 'The gallery item could not be saved.';
        }
    });
}

if (galleryAddButton) galleryAddButton.addEventListener('click', () => openGalleryModal());
galleryCloseButtons.forEach((button) => button.addEventListener('click', closeGalleryModal));
if (galleryManagerGrid) {
    galleryManagerGrid.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-gallery-action]');
        if (!button) return;
        const item = galleryItems.find((entry) => entry.id === button.dataset.id);
        if (!item) return;
        if (button.dataset.galleryAction === 'edit') {
            openGalleryModal(item);
            return;
        }
        if (!window.confirm(`Delete "${item.title}" from the gallery?`)) return;
        try {
            await api.delete(`/gallery/${encodeURIComponent(item.id)}`);
            galleryItems = galleryItems.filter((entry) => entry.id !== item.id);
            renderGalleryManager();
            setGalleryMessage(`"${item.title}" was deleted.`);
            await galleryApi.renderPublicGallery();
        } catch (error) {
            setGalleryMessage(`Gallery item could not be deleted: ${error.message}`, true);
        }
    });
}

function setFounderMediaMessage(message, isError = false) {
    showMessage(founderMediaMessage, message, isError);
}

function renderFounderMedia() {
    if (!founderMediaGrid) return;
    if (!founderMediaItems.length) {
        founderMediaGrid.innerHTML = '<p class="gallery-manager__empty">No founder photos or videos have been added yet.</p>';
        return;
    }
    founderMediaGrid.innerHTML = founderMediaItems.map((item) => {
        const title = founderMediaApi.escapeHtml(item.title);
        const url = founderMediaApi.escapeHtml(item.url);
        const media = item.mimeType.startsWith('video/')
            ? `<video controls preload="metadata" aria-label="${title}"><source src="${url}" type="${founderMediaApi.escapeHtml(item.mimeType)}"></video>`
            : `<img src="${url}" alt="${title}">`;
        return `<article class="gallery-admin-card">
            <div class="gallery-admin-card__image">${media}</div>
            <div class="gallery-admin-card__content">
                <h3 class="gallery-admin-card__title">${title}</h3>
                <span class="gallery-admin-card__category">${item.mimeType.startsWith('video/') ? 'Video' : 'Photo'}</span>
                <div class="gallery-admin-card__actions">
                    <button class="table-action delete" type="button" data-founder-media-action="delete" data-id="${founderMediaApi.escapeHtml(item.id)}">Delete</button>
                </div>
            </div>
        </article>`;
    }).join('');
}

if (founderMediaForm) {
    founderMediaForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const fileInput = founderMediaForm.querySelector('[name="mediaFile"]');
        const file = fileInput.files[0];
        const button = founderMediaForm.querySelector('[type="submit"]');
        const titleInput = founderMediaForm.querySelector('[name="title"]');
        if (!file || !founderMediaApi.isSupportedType(file.type)) {
            setFounderMediaMessage('Choose a supported JPG, PNG, WebP, GIF, MP4, WebM, or OGG file.', true);
            return;
        }
        const maxSize = file.type.startsWith('image/') ? 4 * 1024 * 1024 : 50 * 1024 * 1024;
        if (file.size > maxSize) {
            setFounderMediaMessage(file.type.startsWith('image/')
                ? 'Photos must be 4 MB or smaller.' : 'Videos must be 50 MB or smaller.', true);
            return;
        }
        button.disabled = true;
        try {
            await founderMediaApi.save({
                title: titleInput.value.trim() || file.name.replace(/\.[^.]+$/, ''),
                file
            });
            founderMediaItems = await founderMediaApi.getAll();
            renderFounderMedia();
            founderMediaForm.reset();
            setFounderMediaMessage('Media uploaded and published on the Founder page.');
        } catch (error) {
            setFounderMediaMessage(`Media could not be uploaded: ${error.message}`, true);
        } finally {
            button.disabled = false;
        }
    });
}

if (founderMediaGrid) {
    founderMediaGrid.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-founder-media-action="delete"]');
        if (!button) return;
        const item = founderMediaItems.find((media) => media.id === button.dataset.id);
        if (!item || !window.confirm(`Delete "${item.title}" from the Founder page?`)) return;
        try {
            await founderMediaApi.remove(item.id);
            founderMediaItems = founderMediaItems.filter((media) => media.id !== item.id);
            renderFounderMedia();
            setFounderMediaMessage(`"${item.title}" was deleted.`);
        } catch (error) {
            setFounderMediaMessage(`Media could not be deleted: ${error.message}`, true);
        }
    });
}

if (searchInput) searchInput.addEventListener('input', () => {
    renderRecords();
    renderSubmissions();
});
if (statusFilter) statusFilter.addEventListener('change', renderRecords);
if (submissionFilter) submissionFilter.addEventListener('change', renderSubmissions);

if (submissionsBody) {
    submissionsBody.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-submission-action]');
        if (!button) return;
        const submission = submissions.find((item) => item.id === button.dataset.id);
        if (!submission) return;
        if (button.dataset.submissionAction === 'details') {
            const detailsRow = document.getElementById(button.getAttribute('aria-controls'));
            if (detailsRow) {
                const expanded = button.getAttribute('aria-expanded') === 'true';
                button.setAttribute('aria-expanded', String(!expanded));
                detailsRow.hidden = expanded;
            }
            return;
        }
        try {
            if (button.dataset.submissionAction === 'toggle-status') {
                await api.patch(`/submissions/${encodeURIComponent(submission.id)}`, {
                    status: submission.status === 'New' ? 'Reviewed' : 'New'
                });
            } else if (button.dataset.submissionAction === 'delete'
                && window.confirm(`Delete this ${submissionTypeLabel(submission.type).toLowerCase()} from the inbox?`)) {
                await api.delete(`/submissions/${encodeURIComponent(submission.id)}`);
            } else {
                return;
            }
            submissions = (await api.get('/submissions')).items;
            renderSubmissions();
            showMessage(submissionsMessage, '');
        } catch (error) {
            showMessage(submissionsMessage, `Submission could not be updated: ${error.message}`, true);
        }
    });
}

document.querySelectorAll('.nav-item').forEach((item) => {
    item.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach((node) => node.classList.remove('active'));
        item.classList.add('active');
        if (item.dataset.submissionFilter && submissionFilter) {
            submissionFilter.value = item.dataset.submissionFilter;
            renderSubmissions();
        }
        if (item.dataset.navTarget) {
            document.getElementById(item.dataset.navTarget)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && recordModal?.classList.contains('is-open')) closeRecordModal();
});

initializeAdmin();
