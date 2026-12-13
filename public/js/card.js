document.addEventListener('DOMContentLoaded', async () => {
    const cardUrl = `${window.location.origin}/card`;

    // Theme cycle: system -> light -> dark -> system
    const themeBtn = document.getElementById('card-theme-toggle');
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            const current = localStorage.getItem('theme') || 'system';
            const next = current === 'system' ? 'light' : (current === 'light' ? 'dark' : 'system');
            if (next === 'system') {
                localStorage.removeItem('theme');
                document.documentElement.removeAttribute('data-theme');
            } else {
                localStorage.setItem('theme', next);
                document.documentElement.setAttribute('data-theme', next);
            }
            themeBtn.setAttribute('aria-label', `Theme: ${next}`);
        });
    }

    try {
        const [configRes, socialRes] = await Promise.all([
            fetch('/api/config'),
            fetch('/api/social')
        ]);

        const config = configRes.ok ? await configRes.json() : {};
        const socials = socialRes.ok ? await socialRes.json() : [];

        const name = config.name || 'Jordan Daniels';
        document.title = `${name} — Digital Card`;

        const nameEl = document.getElementById('card-name');
        const titleEl = document.getElementById('card-title');
        const bioEl = document.getElementById('card-bio');
        const classPill = document.getElementById('card-class-pill');
        const classText = document.getElementById('card-class-text');
        const avatarImg = document.getElementById('card-avatar');
        const avatarFallback = document.getElementById('card-avatar-fallback');

        if (nameEl) nameEl.textContent = name;
        if (titleEl) titleEl.textContent = config.title || 'Developer & Creator';
        if (bioEl) bioEl.textContent = config.tagline || config.about_bio || '';

        if (config.class_year && classPill && classText) {
            classText.textContent = `Class of ${config.class_year}`;
            classPill.classList.remove('hidden');
        }

        if (config.about_photo_url && avatarImg && avatarFallback) {
            avatarImg.onerror = () => {
                avatarImg.classList.add('hidden');
                avatarFallback.classList.remove('hidden');
                avatarFallback.textContent = name.trim().charAt(0).toUpperCase() || 'J';
            };
            avatarImg.src = config.about_photo_url;
            avatarImg.alt = name;
            avatarImg.classList.remove('hidden');
            avatarFallback.classList.add('hidden');
        } else if (avatarFallback) {
            avatarFallback.textContent = name.trim().charAt(0).toUpperCase() || 'J';
        }

        const socialsEl = document.getElementById('card-socials');
        if (socialsEl) {
            socialsEl.innerHTML = '';
            if (config.notification_email) {
                const emailLink = document.createElement('a');
                emailLink.className = 'social-item';
                emailLink.href = `mailto:${config.notification_email}`;
                emailLink.innerHTML = `
                    <span class="social-item-left"><i data-lucide="mail"></i> Email</span>
                    <i data-lucide="arrow-up-right"></i>
                `;
                socialsEl.appendChild(emailLink);
            }

            (Array.isArray(socials) ? socials : []).forEach(s => {
                if (!s.url) return;
                const a = document.createElement('a');
                a.className = 'social-item';
                a.href = s.url;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                const iconName = s.icon || 'link';
                a.innerHTML = `
                    <span class="social-item-left"><i data-lucide="${iconName}"></i> ${escapeHtml(s.platform || 'Link')}</span>
                    <i data-lucide="external-link"></i>
                `;
                socialsEl.appendChild(a);
            });
        }
    } catch (err) {
        console.warn('Card load error:', err);
    }

    // Generate QR Code pointing to /card
    const qrBox = document.getElementById('card-qrcode');
    if (qrBox && window.QRCode) {
        new QRCode(qrBox, {
            text: cardUrl,
            width: 148,
            height: 148,
            colorDark: '#0a1220',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H
        });
    }

    // Share / Copy Card Link
    const shareBtn = document.getElementById('share-card-btn');
    const shareLabel = document.getElementById('share-btn-label');
    if (shareBtn) {
        shareBtn.addEventListener('click', async () => {
            if (navigator.share) {
                try {
                    await navigator.share({
                        title: document.title,
                        url: cardUrl
                    });
                    return;
                } catch (_) {
                    // Fall back to clipboard copy if dismissed or unsupported
                }
            }
            try {
                await navigator.clipboard.writeText(cardUrl);
                if (shareLabel) {
                    shareLabel.textContent = 'Copied';
                    setTimeout(() => { shareLabel.textContent = 'Share card'; }, 1800);
                }
            } catch (_) {
                window.prompt('Copy this card link:', cardUrl);
            }
        });
    }

    if (window.lucide) lucide.createIcons();
});

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
