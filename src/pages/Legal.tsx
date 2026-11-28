import { Link } from 'react-router-dom'
import { Footer, MarketingNav } from '../components/ui'
import { usePageMeta } from '../lib/meta'

type Doc = 'privasi' | 'ketentuan'

const CONTENT: Record<Doc, { title: string; meta: string; updated: string; sections: { h: string; p: string }[] }> = {
  privasi: {
    title: 'Kebijakan Privasi · Viralab',
    meta: 'Data apa yang diproses Viralab, di mana disimpan, dan bagaimana Anda bisa menghapusnya.',
    updated: '27 November 2026',
    sections: [
      {
        h: 'Dokumen contoh',
        p: 'Halaman ini adalah contoh kebijakan untuk prototipe Viralab, bukan dokumen legal final. Sebelum dipakai komersial, isinya harus ditinjau bersama penasihat hukum dan disesuaikan dengan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.',
      },
      {
        h: 'Data yang diproses',
        p: 'Prototipe ini tidak mengirim data ke server mana pun. Tautan video, pilihan parameter job, pengaturan trim klip, kuota top-up, dan alamat email pada formulir beta disimpan hanya di localStorage peramban Anda.',
      },
      {
        h: 'Video dan hak cipta',
        p: 'Di versi produksi, video yang Anda unggah diproses untuk membuat klip. Anda menyatakan berhak atas video tersebut. Viralab tidak memakai video pelanggan untuk melatih model tanpa izin tertulis.',
      },
      {
        h: 'Masa simpan',
        p: 'Rencana produksi: sumber dan hasil klip disimpan 90 hari, lalu dihapus otomatis. Anda dapat menghapus klip kapan saja dari dashboard; di prototipe ini cukup dengan mengosongkan data situs di peramban.',
      },
      {
        h: 'Kontak',
        p: 'Pertanyaan tentang data: halo@viralab.id. Permintaan akses, koreksi, atau penghapusan data akan dijawab maksimal 14 hari kerja.',
      },
    ],
  },
  ketentuan: {
    title: 'Ketentuan Layanan · Viralab',
    meta: 'Aturan pemakaian Viralab: akun, kuota, konten pengguna, dan batasan prototipe.',
    updated: '27 November 2026',
    sections: [
      {
        h: 'Status prototipe',
        p: 'Versi yang Anda buka adalah prototipe. Proses render, kualitas QC, dan metrik eksternal disimulasikan. Angka kuota, invoice, dan anggota tim adalah data contoh yang tidak menagih pembayaran apa pun.',
      },
      {
        h: 'Akun dan kuota',
        p: 'Di produksi, satu workspace memiliki kuota Kilat Menit bulanan sesuai paket (Kreator 300, Pro 2.000, Studio 6.000 menit). Kuota dipotong saat job dimulai dan dikembalikan penuh bila render gagal.',
      },
      {
        h: 'Konten pengguna',
        p: 'Anda bertanggung jawab atas video yang diproses dan klip yang dipublikasikan. Dilarang memakai Viralab untuk konten yang melanggar hukum, menyesatkan, atau melanggar hak cipta dan hak privasi orang lain.',
      },
      {
        h: 'Pembayaran dan pembatalan',
        p: 'Rencana produksi memakai Midtrans (QRIS/VA). Langganan dapat dibatalkan kapan saja dan tetap aktif sampai akhir periode. Top-up kuota bersifat prabayar dan tidak dapat diuangkan kembali.',
      },
      {
        h: 'Batasan tanggung jawab',
        p: 'Viralab menyediakan alat bantu produksi, bukan jaminan performa di platform. Keputusan publikasi dan hasil audiens sepenuhnya milik Anda.',
      },
      {
        h: 'Kontak',
        p: 'Pertanyaan komersial dan dukungan: halo@viralab.id.',
      },
    ],
  },
}

export default function Legal({ doc }: { doc: Doc }) {
  const content = CONTENT[doc]
  usePageMeta(content.title, content.meta, `/${doc}`)

  return (
    <>
      <MarketingNav cta="Buat klip" />
      <main className="wrap legal">
        <Link to="/" className="tiny muted">
          ← Beranda
        </Link>
        <h1 className="h2" style={{ marginTop: 12 }}>
          {doc === 'privasi' ? 'Kebijakan Privasi' : 'Ketentuan Layanan'}
        </h1>
        <p className="tiny muted" style={{ marginTop: 6 }}>
          Diperbarui {content.updated} · contoh dokumen untuk prototipe
        </p>

        <div className="legal-body">
          {content.sections.map((section) => (
            <section key={section.h}>
              <h2>{section.h}</h2>
              <p>{section.p}</p>
            </section>
          ))}
        </div>

        <div className="notice" style={{ marginTop: 24 }}>
          <span>
            Butuh jawaban cepat? Tulis ke <a href="mailto:halo@viralab.id">halo@viralab.id</a>. Kami balas di hari
            kerja.
          </span>
        </div>
      </main>
      <Footer />
    </>
  )
}
