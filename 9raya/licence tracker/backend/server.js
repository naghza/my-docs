const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');

const app = express();
app.use(cors());
app.use(express.json());

// ────────────────────────────────────────────────────────────────────────────────
// STATISTIQUES
// ────────────────────────────────────────────────────────────────────────────────
let STATS = { pagesCrawled: 0, totalFound: 0, valid: 0, invalidRemoved: 0, duplicatesRemoved: 0 };
const resetStats = () => { STATS = { pagesCrawled: 0, totalFound: 0, valid: 0, invalidRemoved: 0, duplicatesRemoved: 0 }; };

// ────────────────────────────────────────────────────────────────────────────────
// DICTIONNAIRES
// ────────────────────────────────────────────────────────────────────────────────
const FACULTY_TO_UNIVERSITY = {
    'EST Casablanca': 'Université Hassan II Casablanca',
    'EST Salé': 'Université Mohammed V Rabat',
    'EST Fès': 'Université Sidi Mohammed Ben Abdellah',
    'EST Meknès': 'Université Moulay Ismail',
    'EST Agadir': 'Université Ibn Zohr',
    'EST Essaouira': 'Université Cadi Ayyad',
    'EST Safi': 'Université Cadi Ayyad',
    'EST Khouribga': 'Université Sultan Moulay Slimane',
    'EST Béni Mellal': 'Université Sultan Moulay Slimane',
    'EST Sidi Bennour': 'Université Chouaib Doukkali',
    'EST Berrechid': 'Université Hassan Premier',
    'EST Settat': 'Université Hassan Premier',
    'EST Taza': 'Université Sidi Mohammed Ben Abdellah',
    'EST Nador': 'Université Mohammed Premier',
    'EST Guelmim': 'Université Ibn Zohr',
    'EST Errachidia': 'Université Moulay Ismail',
    'FST Casablanca': 'Université Hassan II Casablanca',
    'FST Rabat': 'Université Mohammed V',
    'FST Fès': 'Université Sidi Mohammed Ben Abdellah',
    'FST Marrakech': 'Université Cadi Ayyad',
    'FST Agadir': 'Université Ibn Zohr',
    'FST Tanger': 'Université Abdelmalek Essaadi',
    'FST Al Hoceima': 'Université Abdelmalek Essaadi',
    'FST Béni Mellal': 'Université Sultan Moulay Slimane',
    'FST Settat': 'Université Hassan Premier',
    'FST Mohammedia': 'Université Hassan II Casablanca',
    'ENSA Agadir': 'Université Ibn Zohr',
    'ENSA Marrakech': 'Université Cadi Ayyad',
    'ENSA Meknès': 'Université Moulay Ismail',
    'ENSA Béni Mellal': 'Université Sultan Moulay Slimane',
    'ENSA Oujda': 'Université Mohammed Premier',
    'ENSA Safi': 'Université Cadi Ayyad',
    'ENSA El Jadida': 'Université Chouaib Doukkali',
    'ENSA Kénitra': 'Université Ibn Tofail',
    'FS Kénitra': 'Université Ibn Tofail',
    "FS Ben M'Sik": 'Université Hassan II Casablanca',
    'FS Oujda': 'Université Mohammed Premier',
    'FS Meknès': 'Université Moulay Ismail',
    'FSJES Meknès': 'Université Moulay Ismail',
    'FLSH Meknès': 'Université Moulay Ismail',
};

const CITY_TO_UNIVERSITY = {
    'Casablanca': 'Université Hassan II Casablanca',
    'Rabat': 'Université Mohammed V',
    'Fès': 'Université Sidi Mohammed Ben Abdellah',
    'Marrakech': 'Université Cadi Ayyad',
    'Agadir': 'Université Ibn Zohr',
    'Tanger': 'Université Abdelmalek Essaadi',
    'Meknès': 'Université Moulay Ismail',
    'Oujda': 'Université Mohammed Premier',
    'Kénitra': 'Université Ibn Tofail',
    'Béni Mellal': 'Université Sultan Moulay Slimane',
    'Settat': 'Université Hassan Premier',
    'El Jadida': 'Université Chouaib Doukkali',
    'Safi': 'Université Cadi Ayyad',
    'Essaouira': 'Université Cadi Ayyad',
    'Mohammedia': 'Université Hassan II Casablanca',
    'Khouribga': 'Université Sultan Moulay Slimane',
    'Tétouan': 'Université Abdelmalek Essaadi',
    'Al Hoceima': 'Université Abdelmalek Essaadi',
    'Salé': 'Université Mohammed V',
    'Errachidia': 'Université Moulay Ismail',
    'Ifrane': 'Université Al Akhawayn',
    'Sidi Bennour': 'Université Chouaib Doukkali',
};

const KEYWORDS_INCLUDE = [
    'informatique', 'développement', 'digital', 'numérique', 'logiciel',
    'génie logiciel', 'génie informatique', 'web', 'mobile', 'full stack',
    'intelligence artificielle', 'data', 'cloud', 'devops', 'cybersécurité',
    'réseaux', "systèmes d'information", 'programmation', 'multimédia',
    'bachelor en technologie', 'sciences et techniques', 'licence st',
    'licence professionnelle', "licence d'excellence", 'technologie',
    'électronique', 'systèmes embarqués', 'systèmes intelligents', 'iot',
    'e-commerce', 'management si', 'transformation digitale', 'géomatique',
];

const KEYWORDS_EXCLUDE = [
    'résultat', 'présélection', 'preselection', 'admissibles', 'admis',
    'convocation', 'classement', 'délibération', "liste d'attente",
    'enseignement', 'pédagogie', 'lettres', 'géographie', 'philosophie',
    'arabe', 'anglais', 'espagnol', 'langues', 'droit', 'notariat', 'tourisme',
    'biologie', 'chimie', 'géologie', 'géophysique', 'agriculture', 'vétérinaire',
    'médecine', 'pharmacie', 'sport', 'éducation physique', 'architecture',
    "cycle d'ingénieur", 'mathématique', 'comptabilité', 'finance',
    'marketing', 'histoire', 'botanique', 'mécanique', 'génie civil',
];

const isCompatible = (text) => {
    const lower = (text || '').toLowerCase();
    if (KEYWORDS_EXCLUDE.some(kw => lower.includes(kw))) return false;
    return KEYWORDS_INCLUDE.some(kw => lower.includes(kw));
};

// ────────────────────────────────────────────────────────────────────────────────
// NORMALISATION / DATES
// ────────────────────────────────────────────────────────────────────────────────
const MONTH_FR = {
    'janvier': '01', 'fevrier': '02', 'mars': '03', 'avril': '04',
    'mai': '05', 'juin': '06', 'juillet': '07', 'aout': '08',
    'septembre': '09', 'octobre': '10', 'novembre': '11', 'decembre': '12',
};

const deaccent = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const monthNum = (word) => {
    const key = deaccent(word).substring(0, 4);
    for (const [k, v] of Object.entries(MONTH_FR)) {
        if (k.startsWith(key)) return v;
    }
    return '';
};

const parseDate = (str) => {
    if (!str) return '';
    str = str.trim();
    // DD/MM/YYYY or DD-MM-YYYY
    const m1 = str.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})/);
    if (m1) return `${m1[3]}-${m1[2].padStart(2, '0')}-${m1[1].padStart(2, '0')}`;
    // "23 juillet 2026"
    const m2 = str.match(/(\d{1,2})\s+([a-zéûôàùèâê]{3,})\s+(20\d{2})/i);
    if (m2) {
        const mm = monthNum(m2[2]);
        if (mm) return `${m2[3]}-${mm}-${m2[1].padStart(2, '0')}`;
    }
    return '';
};

const MP = '(?:janvier|f[eé]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[eé]cembre)';
const DOW = '(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\\s+)?';

const extractDates = (text) => {
    let openingDate = '';
    let deadline = '';

    // "du [dow] 23 juillet [2026] au [dow] 10 septembre 2026"
    const r1 = text.match(new RegExp(`du\\s+${DOW}(\\d{1,2}\\s+${MP})(?:\\s+20\\d{2})?\\s+au\\s+${DOW}(\\d{1,2}\\s+${MP}\\s+20\\d{2})`, 'i'));
    if (r1) {
        const yr = (r1[2].match(/20\d{2}/) || [])[0] || '';
        openingDate = parseDate(r1[1] + (yr ? ` ${yr}` : ''));
        deadline = parseDate(r1[2]);
        if (deadline) return { openingDate, deadline };
    }

    // "du 01/07/2026 au 30/08/2026"
    const r2 = text.match(/du\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]20\d{2})\s+au\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]20\d{2})/i);
    if (r2) {
        openingDate = parseDate(r2[1]);
        deadline = parseDate(r2[2]);
        if (deadline) return { openingDate, deadline };
    }

    // deadline keywords
    const dlMatch = text.match(new RegExp(`(?:jusqu[''\\u2019]au|date limite|cl[oô]ture|fin des inscriptions|avant le)[:\\s]+${DOW}(\\d{1,2}\\s+${MP}\\s+20\\d{2}|\\d{1,2}[\\/\\-]\\d{1,2}[\\/\\-]20\\d{2})`, 'i'));
    if (dlMatch) deadline = parseDate(dlMatch[1]);

    // opening date keywords
    const odMatch = text.match(new RegExp(`(?:à partir du|dès le|pr[eé]inscription(?:\\s+en ligne)?\\s*:?\\s*)${DOW}(\\d{1,2}\\s+${MP}\\s+20\\d{2})`, 'i'));
    if (odMatch) openingDate = parseDate(odMatch[1]);

    // Fallback: "Préinscription en ligne : 23 juillet au 10 septembre 2026"
    const r3 = text.match(new RegExp(`r[eé]inscription[^\\d]*(\\d{1,2}\\s+${MP})(?:\\s+20\\d{2})?\\s+au\\s+(\\d{1,2}\\s+${MP}\\s+20\\d{2})`, 'i'));
    if (r3 && !deadline) {
        const yr = (r3[2].match(/20\d{2}/) || [])[0] || '';
        if (!openingDate) openingDate = parseDate(r3[1] + (yr ? ` ${yr}` : ''));
        deadline = parseDate(r3[2]);
    }

    return { openingDate, deadline };
};

// ────────────────────────────────────────────────────────────────────────────────
// EXTRACTION VILLE / ÉTABLISSEMENT / UNIVERSITÉ
// ────────────────────────────────────────────────────────────────────────────────
const extractCity = (text) => {
    const CITIES_RE = [
        ['Casablanca', /\bcasablanca\b/i],
        ['Rabat', /\brabat\b/i],
        ['Fès', /\bf[eè]s\b/i],
        ['Marrakech', /\bmarrakech\b/i],
        ['Agadir', /\bagadir\b/i],
        ['Tanger', /\btanger\b/i],
        ['Meknès', /\bmekn[eè]s\b/i],
        ['Oujda', /\boujda\b/i],
        ['Kénitra', /\bk[eé]nitra\b/i],
        ['Béni Mellal', /\bb[eé]ni\s+mellal\b/i],
        ['Settat', /\bsettat\b/i],
        ['El Jadida', /\bel\s+jadida\b/i],
        ['Safi', /\bsafi\b/i],
        ['Essaouira', /\bessaouira\b/i],
        ['Mohammedia', /\bmohammedia\b/i],
        ['Khouribga', /\bkhouribga\b/i],
        ['Tétouan', /\bt[eé]touan\b/i],
        ['Al Hoceima', /\bal\s+hoceima\b/i],
        ['Salé', /\bsal[eé]\b/i],
        ['Errachidia', /\berrachidia\b/i],
        ['Sidi Bennour', /\bsidi\s+bennour\b/i],
    ];
    for (const [city, re] of CITIES_RE) {
        if (re.test(text)) return city;
    }
    return '';
};

const extractFaculty = (text, city) => {
    const patterns = ['EST', 'FST', 'ENSA', 'FSJES', 'FLSH', 'FS', 'INPT', 'INNIA', 'ISCAE'];
    for (const p of patterns) {
        if (new RegExp(`\\b${p}\\b`, 'i').test(text)) {
            if (p === 'INPT') return 'INPT Rabat';
            if (p === 'INNIA') return 'INNIA Settat';
            if (p === 'ISCAE') return 'ISCAE';
            if (city) return `${p} ${city}`;
            return p;
        }
    }
    return '';
};

const resolveUniversity = (faculty, city) => {
    if (faculty) {
        const fl = faculty.toLowerCase();
        for (const [key, val] of Object.entries(FACULTY_TO_UNIVERSITY)) {
            if (key.toLowerCase() === fl) return val;
        }
        for (const [key, val] of Object.entries(FACULTY_TO_UNIVERSITY)) {
            if (city && key.toLowerCase().includes(faculty.toLowerCase().split(' ')[0]) && key.toLowerCase().includes(city.toLowerCase())) return val;
        }
    }
    return city ? (CITY_TO_UNIVERSITY[city] || '') : '';
};

const cleanTitle = (title) => {
    let t = title
        .replace(/202[0-9][-\/]202[0-9]/g, '')
        .replace(/Inscription\s+au\s+Concours\s+d[''']accès\s+(en\s+)?/i, '')
        .replace(/Inscription\s+(Licence|Bachelor|LST)\s+/i, '$1 ')
        .replace(/Inscription\s+en\s+/i, '')
        .replace(/Inscription\s+/i, '')
        .replace(/au\s+Concours\s+d[''']accès\s+/i, '')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
    return t.charAt(0).toUpperCase() + t.slice(1);
};

// ────────────────────────────────────────────────────────────────────────────────
// HTTP CLIENT
// ────────────────────────────────────────────────────────────────────────────────
const HTTP = axios.create({
    timeout: 15000,
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36' }
});

// ────────────────────────────────────────────────────────────────────────────────
// PARSER 1: orientation-chabab.com
// WordPress theme — article links inside main content area
// ────────────────────────────────────────────────────────────────────────────────
const parseOrientationChabab = async () => {
    const results = [];
    const seenUrls = new Set();
    let url = 'https://orientation-chabab.com/licence-professionnelle';
    let page = 0;

    while (url && page < 10) {
        page++;
        STATS.pagesCrawled++;
        console.log(`[Chabab] Page ${page}: ${url}`);
        try {
            const { data } = await HTTP.get(url);
            const $ = cheerio.load(data);
            const links = [];
            $('a').each((_, el) => {
                let href = $(el).attr('href') || '';
                if (href.startsWith('/')) href = 'https://orientation-chabab.com' + href;
                const titleRaw = $(el).text().trim() || $(el).attr('title') || '';
                if (!href.includes('orientation-chabab.com/licence-professionnelle/')) return;
                if (!titleRaw || href.includes('/page/') || seenUrls.has(href)) return;
                if (titleRaw.length < 10) return;
                if (!isCompatible(titleRaw)) return;
                seenUrls.add(href);
                links.push({ url: href, titleRaw });
                STATS.totalFound++;
            });

            for (const { url: artUrl, titleRaw } of links) {
                try {
                    const { data: artHtml } = await HTTP.get(artUrl);
                    const $a = cheerio.load(artHtml);
                    $a('script,style,nav,footer,.widget,.sidebar,.advertisement,noscript').remove();
                    const content = ($a('.entry-content, .post-content, .post-inner').first().text() || $a('body').text()).replace(/\s+/g, ' ');
                    const { openingDate, deadline } = extractDates(content);
                    const city = extractCity(titleRaw) || extractCity(content);
                    const faculty = extractFaculty(titleRaw, city) || extractFaculty(content, city);
                    const university = resolveUniversity(faculty, city);
                    const licence = cleanTitle(titleRaw);
                    results.push({ university, faculty, city, licence, openingDate, deadline, officialLink: artUrl });
                    console.log(`  ✓ ${licence.substring(0, 50)} | ${city} | DL: ${deadline}`);
                } catch (e) {
                    console.error(`  ✗ ${artUrl.substring(40)} — ${e.message}`);
                }
            }
            // WordPress pagination
            let next = $('a.next.page-numbers, a[rel="next"]').first().attr('href') || null;
            if (!next) {
                const current = parseInt($('span.current').text() || '1', 10);
                next = $(`a.page-numbers:contains("${current + 1}")`).attr('href') || null;
            }
            url = next;
        } catch (err) {
            console.error(`[Chabab] Error: ${err.message}`);
            break;
        }
    }
    return results;
};

// ────────────────────────────────────────────────────────────────────────────────
// PARSER 2: licence-professionnelle-maroc.com
// Blogger platform — links in post-title elements, pagination via blog-pager-older-link
// ────────────────────────────────────────────────────────────────────────────────
const parseLicenceMaroc = async () => {
    const results = [];
    const seenUrls = new Set();
    let url = 'https://www.licence-professionnelle-maroc.com/';
    let page = 0;

    while (url && page < 10) {
        page++;
        STATS.pagesCrawled++;
        console.log(`[LicenceMaroc] Page ${page}: ${url}`);
        try {
            const { data } = await HTTP.get(url);
            const $ = cheerio.load(data);
            const links = [];
            $('h3.post-title a, h2.post-title a, .post-title a, h3 a, h2 a').each((_, el) => {
                const href = $(el).attr('href') || '';
                const titleRaw = $(el).text().trim();
                if (!href.includes('licence-professionnelle-maroc.com/20')) return;
                if (!titleRaw || titleRaw.length < 10 || seenUrls.has(href)) return;
                if (!isCompatible(titleRaw)) return;
                seenUrls.add(href);
                links.push({ url: href, titleRaw });
                STATS.totalFound++;
            });

            for (const { url: artUrl, titleRaw } of links) {
                try {
                    const { data: artHtml } = await HTTP.get(artUrl);
                    const $a = cheerio.load(artHtml);
                    $a('script,style,nav,footer,.widget,.sidebar,.LinkList,.blog-pager,noscript').remove();
                    const content = ($a('.post-body, .entry-content').first().text() || $a('body').text()).replace(/\s+/g, ' ');
                    const { openingDate, deadline } = extractDates(content);
                    const city = extractCity(titleRaw) || extractCity(content);
                    const faculty = extractFaculty(titleRaw) || extractFaculty(content);
                    const university = resolveUniversity(faculty, city);
                    const licence = cleanTitle(titleRaw);
                    results.push({ university, faculty, city, licence, openingDate, deadline, officialLink: artUrl });
                    console.log(`  ✓ ${licence.substring(0, 50)} | ${city} | DL: ${deadline}`);
                } catch (e) {
                    console.error(`  ✗ ${artUrl.substring(40)} — ${e.message}`);
                }
            }
            // Blogger pagination
            url = $('a.blog-pager-older-link').attr('href') || null;
        } catch (err) {
            console.error(`[LicenceMaroc] Error: ${err.message}`);
            break;
        }
    }
    return results;
};

// ────────────────────────────────────────────────────────────────────────────────
// VALIDATION & DÉDUPLICATION
// ────────────────────────────────────────────────────────────────────────────────
const validateAndDedup = (records) => {
    const valid = [];
    const seenUrls = new Set();
    const seenKeys = new Set();
    const today = new Date(); today.setHours(0, 0, 0, 0);

    for (const r of records) {
        const reason = (msg) => { console.log(`  [SKIP] ${msg} — ${(r.licence || '').substring(0, 40)}`); STATS.invalidRemoved++; };

        if (!r.university || r.university.length < 3) { reason('no university'); continue; }
        if (!r.city || r.city.length < 2) { reason('no city'); continue; }
        if (!r.licence || r.licence.length < 5) { reason('no licence'); continue; }
        if (!r.officialLink || !r.officialLink.startsWith('http')) { reason('no link'); continue; }

        // Deadline is required — but we allow records with openingDate even if deadline is missing
        // (some articles only mention opening, not deadline yet)
        if (!r.deadline && !r.openingDate) { reason('no dates at all'); continue; }

        // If deadline exists, check it's not expired
        if (r.deadline) {
            const d = new Date(r.deadline); d.setHours(0, 0, 0, 0);
            if (d < today) { reason('expired'); continue; }
        }

        // Dedup by URL
        if (seenUrls.has(r.officialLink)) { STATS.duplicatesRemoved++; continue; }

        // Dedup by content
        const key = `${r.university}|${r.licence}`.toLowerCase().trim();
        if (seenKeys.has(key)) { STATS.duplicatesRemoved++; continue; }

        seenUrls.add(r.officialLink);
        seenKeys.add(key);

        r.id = r.officialLink.split('/').filter(Boolean).pop().replace(/[^a-zA-Z0-9]/g, '') + Math.floor(Math.random() * 10000);
        r.academicYear = '2026/2027';
        r.status = 'Non déposée';
        r.notes = '';

        valid.push(r);
        STATS.valid++;
    }
    return valid;
};

// ────────────────────────────────────────────────────────────────────────────────
// ENDPOINT
// ────────────────────────────────────────────────────────────────────────────────
app.get('/api/licences', async (req, res) => {
    console.log('\n╔══════════════════════════════════════╗');
    console.log('║     DÉMARRAGE DU SCRAPING            ║');
    console.log('╚══════════════════════════════════════╝\n');
    resetStats();

    const settled = await Promise.allSettled([
        parseOrientationChabab(),
        parseLicenceMaroc(),
    ]);

    let all = [];
    for (const r of settled) {
        if (r.status === 'fulfilled') all = all.concat(r.value);
        else console.error('Crawl failed:', r.reason?.message);
    }

    const final = validateAndDedup(all);

    console.log('\n╔══════════════════════════════════════╗');
    console.log('║     RAPPORT FINAL                    ║');
    console.log('╠══════════════════════════════════════╣');
    console.log(`║ Pages crawlées      : ${String(STATS.pagesCrawled).padEnd(14)}║`);
    console.log(`║ Annonces trouvées   : ${String(STATS.totalFound).padEnd(14)}║`);
    console.log(`║ Invalides supprimés : ${String(STATS.invalidRemoved).padEnd(14)}║`);
    console.log(`║ Doublons supprimés  : ${String(STATS.duplicatesRemoved).padEnd(14)}║`);
    console.log(`║ ✓ Valides finales   : ${String(STATS.valid).padEnd(14)}║`);
    console.log('╚══════════════════════════════════════╝\n');

    res.json(final);
});

const PORT = 3001;
app.listen(PORT, () => {
    console.log(`\nBackend Suivi Licences – PORT ${PORT}`);
    console.log(`API: http://localhost:${PORT}/api/licences`);
});
