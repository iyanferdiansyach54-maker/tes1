/**
 * 45° Bakery Co. - Products and Articles Database
 */

window.products = [
  {
    id: 'strawberry-bloom',
    name: 'Strawberry Bloom',
    price: 189000,
    category: 'whole',
    badge: 'Best seller',
    image: 'assets/images/strawberry-bloom.png',
    description: 'Classic cheesecake dengan strawberry compote segar.',
    size: '18 cm · 6–8 porsi'
  },
  {
    id: 'burnt-basque',
    name: 'Burnt Basque',
    price: 179000,
    category: 'whole',
    badge: 'Rich & creamy',
    image: 'assets/images/burnt-basque.png',
    description: 'Basque cheesecake dengan caramelized top dan creamy center.',
    size: '18 cm · 6–8 porsi'
  },
  {
    id: 'blueberry-cloud',
    name: 'Blueberry Cloud',
    price: 195000,
    category: 'whole',
    badge: 'Fresh pick',
    image: 'assets/images/blueberry-cloud.png',
    description: 'Cheesecake ringan dengan blueberry compote yang sedikit tangy.',
    size: '18 cm · 6–8 porsi'
  },
  {
    id: 'matcha-garden',
    name: 'Matcha Garden',
    price: 199000,
    category: 'whole',
    badge: 'Less sweet',
    image: 'assets/images/matcha-garden.png',
    description: 'Matcha cheesecake earthy dengan white chocolate cream.',
    size: '18 cm · 6–8 porsi'
  },
  {
    id: 'choco-berry',
    name: 'Choco Berry Slice',
    price: 42000,
    category: 'slice',
    badge: 'Chocolate lover',
    image: 'assets/images/choco-berry.png',
    description: 'Dark chocolate cheesecake dengan sentuhan berry.',
    size: '1 slice'
  },
  {
    id: 'lotus-caramel',
    name: 'Lotus Caramel Slice',
    price: 39000,
    category: 'slice',
    badge: 'Crunchy top',
    image: 'assets/images/lotus-caramel.png',
    description: 'Cheesecake caramel dengan Lotus biscuit crumble.',
    size: '1 slice'
  },
  {
    id: 'mini-mix',
    name: 'Mini Mix Box',
    price: 128000,
    category: 'hamper',
    badge: 'Easy sharing',
    image: 'assets/images/mini-mix.png',
    description: 'Empat mini cheesecake dengan rasa pilihan.',
    size: '4 pcs'
  },
  {
    id: 'tiramisu-cheese',
    name: 'Tiramisu Cheese Box',
    price: 149000,
    category: 'hamper',
    badge: 'Coffee mood',
    image: 'assets/images/tiramisu-cheese.png',
    description: 'Layer mascarpone-cheese, coffee, dan cocoa.',
    size: 'Box 16 cm'
  }
];

window.articles = {
  storage: {
    eyebrow: 'Cheesecake 101',
    title: 'Cara menyimpan cheesecake agar teksturnya tetap creamy',
    content: '<p>Simpan cheesecake di chiller dengan suhu 2–5°C dan tetap di dalam box tertutup agar tidak menyerap aroma makanan lain.</p><h3>Sebelum disajikan</h3><p>Keluarkan 10–15 menit sebelum dimakan. Teksturnya akan sedikit lebih lembut dan rasa kejunya lebih keluar.</p><h3>Hindari freezer untuk konsumsi dekat</h3><p>Freezer aman untuk penyimpanan lebih lama, tetapi proses thawing yang kurang tepat bisa membuat permukaan berair. Untuk rasa terbaik, habiskan maksimal tiga hari.</p>'
  },
  flavor: {
    eyebrow: 'Flavor guide',
    title: 'Pilih rasa cheesecake berdasarkan mood kamu',
    content: '<p>Lagi butuh comfort food? Burnt Basque dan Lotus Caramel punya rasa hangat serta creamy.</p><h3>Mood fresh</h3><p>Strawberry Bloom dan Blueberry Cloud terasa lebih ringan karena ada acidity dari buah.</p><h3>Mood fokus</h3><p>Matcha Garden atau Tiramisu Cheese cocok untuk teman kerja karena profil rasanya lebih deep dan tidak terlalu manis.</p>'
  },
  party: {
    eyebrow: 'Celebration guide',
    title: 'Checklist pesan custom cake biar hasilnya sesuai ekspektasi',
    content: '<p>Siapkan tanggal acara, jumlah tamu, referensi warna, tulisan di cake, dan informasi alergi sebelum konsultasi.</p><h3>Kasih referensi, bukan perintah kabur</h3><p>Contoh visual membantu tim memahami vibe yang kamu mau. Jelaskan juga elemen yang wajib ada dan yang harus dihindari.</p><h3>Pesan lebih awal</h3><p>Minimal H-3 untuk desain sederhana dan H-7 untuk desain kompleks. Waktu ekstra bikin hasil lebih matang, bukan cuma kuenya.</p>'
  }
};
