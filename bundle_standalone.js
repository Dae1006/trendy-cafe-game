// Gộp index.html cùng mọi file CSS/JS trong máy thành một file duy nhất.
const fs = require('fs'), OUT = 'trendy-cafe-v17-standalone.html';
let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/<link rel="stylesheet" href="(?!https?:)([^"?]+)(?:\?[^"]*)?">/g, (m, f) => '<style>\n' + fs.readFileSync(f, 'utf8') + '\n</style>');
html = html.replace(/<script src="(?!https?:)([^"?]+)(?:\?[^"]*)?"><\/script>/g, (m, f) => '<script>\n' + fs.readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script') + '\n</' + 'script>');
// Mở bằng file:// thì không tải được JSON, nên kèm sẵn chuyện của ngày đóng gói
html = html.replace('</head>', () => '<script>window.TRENDY_NEWS = ' + fs.readFileSync('events/news.json', 'utf8').replace(/^\uFEFF/, '').replace(/</g, '\\u003c') + ';</script>\n</head>');
fs.writeFileSync(OUT, html);
console.log('WROTE', OUT, Math.round(html.length / 1024) + ' KB');
