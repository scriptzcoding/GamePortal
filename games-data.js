/* =====================================================
   GamePortal - games-data.js
   Nguồn dữ liệu DUY NHẤT cho danh sách game và thể loại.
   Thêm game mới: thêm 1 dòng vào GP_GAMES, tạo trang chi-tiet-<id>.html
   và file chi-tiet-<id>.js tương ứng.
   ===================================================== */
window.GP_CATEGORIES = [
    { key: 'rpg',      label: 'Nhập Vai & Phiêu Lưu',   tags: ['Hành Động RPG', 'Fantasy', 'Souls-like'] },
    { key: 'strategy', label: 'Chiến Thuật & Mô Phỏng', tags: ['Sci-Fi', 'Chiến Thuật'] },
    { key: 'shooter',  label: 'Hành Động & Bắn Súng',   tags: ['Tactical FPS', 'Bắn Súng'] },
    { key: 'racing',   label: 'Đua Xe & Thể Thao',      tags: ['Đua Xe', 'Thể Thao'] }
];

window.GP_GAMES = [
    { id: 'neon-cyberpunk-2088', name: 'Neon Cyberpunk 2088', price: 590000, tag: 'Hành Động RPG', image: 'images/neon-cyberpunk-2088.jpg' },
    { id: 'realm-of-legends',    name: 'Realm of Legends',    price: 450000, tag: 'Fantasy',       image: 'images/realm-of-legends.jpg' },
    { id: 'starlight-vanguard',  name: 'Starlight Vanguard',  price: 520000, tag: 'Sci-Fi',        image: 'images/starlight-vanguard.jpg' },
    { id: 'apex-overdrive',      name: 'Apex Overdrive',      price: 380000, tag: 'Đua Xe',        image: 'images/apex-overdrive.jpg' },
    { id: 'shadows-of-eldoria',  name: 'Shadows of Eldoria',  price: 480000, tag: 'Souls-like',    image: 'images/shadows-of-eldoria.jpg' },
    { id: 'velocity-strike',     name: 'Velocity Strike',     price: 0,      tag: 'Tactical FPS',  image: 'images/velocity-strike.jpg' },
    { id: 'iron-dominion',       name: 'Iron Dominion',       price: 420000, tag: 'Chiến Thuật',   image: 'images/iron-dominion.svg' },
    { id: 'drift-circuit',       name: 'Drift Circuit',       price: 350000, tag: 'Đua Xe',        image: 'images/drift-circuit.svg' },
    { id: 'nightfall-protocol',  name: 'Nightfall Protocol',  price: 310000, tag: 'Bắn Súng',      image: 'images/nightfall-protocol.svg' },
    { id: 'echoes-of-aether',    name: 'Echoes of Aether',    price: 410000, tag: 'Fantasy',       image: 'images/echoes-of-aether.svg' },
    { id: 'pitch-masters',       name: 'Pitch Masters',       price: 290000, tag: 'Thể Thao',      image: 'images/pitch-masters.svg' },
    { id: 'hollow-crown',        name: 'Hollow Crown',        price: 470000, tag: 'Souls-like',    image: 'images/hollow-crown.svg' }
].map(function (g) {
    g.href = 'chi-tiet-' + g.id + '.html';
    return g;
});
