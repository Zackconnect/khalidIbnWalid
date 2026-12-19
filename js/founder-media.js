(function () {
    'use strict';

    const supportedTypes = new Set([
        'image/jpeg', 'image/png', 'image/webp', 'image/gif',
        'video/mp4', 'video/webm', 'video/ogg'
    ]);

    async function getAll() {
        const result = await window.KWApi.get('/founder-media');
        return result.items;
    }

    async function save(item) {
        const formData = new FormData();
        formData.set('title', item.title);
        formData.set('mediaFile', item.file, item.file.name);
        return window.KWApi.post('/founder-media', formData);
    }

    async function remove(id) {
        return window.KWApi.delete(`/founder-media/${encodeURIComponent(id)}`);
    }

    function isSupportedType(type) {
        return supportedTypes.has(type);
    }

    function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, (character) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[character]);
    }

    window.KWFounderMedia = { escapeHtml, getAll, isSupportedType, remove, save };
})();
