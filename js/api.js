(function () {
    'use strict';

    const baseUrl = window.KW_API_URL
        || (window.location.protocol === 'file:' ? 'http://localhost:3000/api' : '/api');

    async function request(path, options = {}) {
        const headers = new Headers(options.headers || {});
        const isFormData = options.body instanceof FormData;
        if (options.body && !isFormData) {
            headers.set('Content-Type', 'application/json');
        }

        const response = await fetch(`${baseUrl}${path}`, {
            ...options,
            headers,
            credentials: 'include'
        });
        let result = {};
        if (response.status !== 204) {
            const body = await response.text();
            if (!body.trim()) {
                throw new Error(`Server returned an empty response (${response.status}).`);
            }
            try {
                result = JSON.parse(body);
            } catch {
                throw new Error(response.ok
                    ? `Server returned an invalid JSON response (${response.status}).`
                    : `Request failed (${response.status}); server returned a non-JSON response.`);
            }
        }
        if (!response.ok) {
            throw new Error(result && result.error || `Request failed (${response.status}).`);
        }
        return result;
    }

    window.KWApi = {
        request,
        get: (path) => request(path),
        post: (path, body) => request(path, {
            method: 'POST',
            body: body instanceof FormData ? body : JSON.stringify(body)
        }),
        put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
        patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
        delete: (path) => request(path, { method: 'DELETE' })
    };
})();
