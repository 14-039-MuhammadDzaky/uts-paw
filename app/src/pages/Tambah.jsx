import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useKoleksi from '../hooks/useKoleksi.js'
import './Tambah.css'

const KATEGORI_TUGAS = ['Kuliah', 'Praktikum', 'Organisasi', 'Pribadi']

const awal = {
    judul: '',
    kategori: 'Kuliah',
    deskripsi: '',
    tahun: new Date().getFullYear().toString(),
    tautan: ''
}

export default function Tambah() {
    const { tambahItem } = useKoleksi()
    const navigate = useNavigate()
    const [form, setForm] = useState(awal)
    const [galat, setGalat] = useState('')
    const [menyimpan, setMenyimpan] = useState(false)

    // State fitur AI
    const [memuatAI, setMemuatAI] = useState(false)
    const [galatAI, setGalatAI] = useState('')
    const [infoAI, setInfoAI] = useState(null)
    const abortRef = useRef(null)

    const ubah = (e) => setForm({ ...form, [e.target.name]: e.target.value })

    const mintaSaranAI = async () => {
        if (!form.judul || form.judul.trim().length < 3) {
            setGalatAI('Isi judul tugas minimal 3 karakter sebelum meminta saran AI.')
            return
        }

        setGalatAI('')
        setInfoAI(null)
        const controller = new AbortController()
        abortRef.current = controller
        setMemuatAI(true)

        try {
            const res = await fetch('http://127.0.0.1:8000/ai/saran-tugas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    judul: form.judul.trim(),
                    deskripsi: form.deskripsi,
                    daftar_kategori: KATEGORI_TUGAS,
                }),
                signal: controller.signal,
            })

            if (res.status === 502) {
                throw new Error('Layanan AI gagal merespons dengan format valid (502).')
            }
            if (!res.ok) {
                throw new Error(`Permintaan AI gagal (${res.status}).`)
            }

            const data = await res.json()
            const kategoriCocok =
                KATEGORI_TUGAS.find(
                    (k) => k.toLowerCase() === (data.kategori_saran || '').toLowerCase()
                ) || form.kategori

            setForm((prev) => ({
                ...prev,
                kategori: kategoriCocok,
                deskripsi: data.ringkasan_deskripsi || prev.deskripsi,
            }))
            setInfoAI({ keyakinan: data.keyakinan })
        } catch (err) {
            if (err.name === 'AbortError') {
                setGalatAI('Permintaan saran AI dibatalkan.')
            } else {
                setGalatAI(err.message || 'Gagal menghubungi layanan AI.')
            }
        } finally {
            setMemuatAI(false)
            abortRef.current = null
        }
    }

    const batalkanAI = () => {
        if (abortRef.current) abortRef.current.abort()
    }

    const simpan = async (e) => {
        e.preventDefault()

        if (!form.judul || form.judul.trim().length < 3) {
            setGalat('Judul wajib diisi minimal 3 karakter')
            return
        }

        setGalat('')
        setMenyimpan(true)
        try {
            await tambahItem({
                judul: form.judul.trim(),
                kategori: form.kategori,
                deskripsi: form.deskripsi,
                teknologi: form.deskripsi,
                tahun: form.tahun || new Date().getFullYear().toString(),
                tautan: form.tautan || '',
            })
            navigate('/koleksi')
        } catch (err) {
            setGalat(err.message || 'Gagal menyimpan tugas ke database')
        } finally {
            setMenyimpan(false)
        }
    }

    return (
        <form className='formulir' onSubmit={simpan} noValidate>
            <h1>Tambah Tugas</h1>

            <label htmlFor="judul">Judul Tugas</label>
            <input
                id="judul"
                name="judul"
                value={form.judul}
                onChange={ubah}
                placeholder="Contoh: Laporan Praktikum Pemweb Minggu 13"
            />
            {galat && <p role="alert">{galat}</p>}

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', margin: '10px 0' }}>
                <button
                    type="button"
                    onClick={mintaSaranAI}
                    disabled={memuatAI}
                >
                    {memuatAI ? 'Meminta Saran AI...' : 'Saran Kategori & Deskripsi AI'}
                </button>

                {memuatAI && (
                    <button type="button" onClick={batalkanAI}>
                        Batalkan
                    </button>
                )}
            </div>

            {memuatAI && (
                <p role="status" style={{ fontSize: '0.9rem', color: '#2563eb' }}>
                    AI sedang menganalisis judul tugas... (±3–8 detik)
                </p>
            )}

            {galatAI && (
                <p role="alert" style={{ color: '#dc2626', fontSize: '0.9rem' }}>
                    {galatAI}
                </p>
            )}

            {infoAI && (
                <div style={{ padding: '10px', border: '1px solid #93c5fd', borderRadius: '6px', marginBottom: '12px' }}>
                    <span style={{ backgroundColor: '#dbeafe', color: '#1e40af', padding: '2px 8px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        Dibuat AI
                    </span>
                    <span style={{ marginLeft: '8px', fontSize: '0.85rem' }}>
                        Keyakinan: {Math.round(infoAI.keyakinan * 100)}%
                        {infoAI.keyakinan < 0.6 ? ' (Keyakinan rendah — harap periksa kembali)' : ''}
                    </span>
                    <p style={{ fontSize: '0.85rem', margin: '6px 0 0' }}>
                        Kategori dan deskripsi di bawah otomatis diisi AI dan dapat Anda edit sebelum disimpan.
                    </p>
                </div>
            )}

            <label htmlFor="kategori">Kategori</label>
            <select id="kategori" name="kategori" value={form.kategori} onChange={ubah}>
                {KATEGORI_TUGAS.map((kat) => (
                    <option key={kat} value={kat}>{kat}</option>
                ))}
            </select>

            <label htmlFor="deskripsi">Deskripsi / Catatan Tugas</label>
            <textarea
                id="deskripsi"
                name="deskripsi"
                rows={4}
                value={form.deskripsi}
                onChange={ubah}
                placeholder="Ringkasan atau detail pengerjaan tugas..."
            />

            <label htmlFor="tahun">Tahun</label>
            <input id="tahun" name="tahun" type="number" value={form.tahun} onChange={ubah} />

            <label htmlFor="tautan">Tautan Referensi / Repo (Opsional)</label>
            <input id="tautan" name="tautan" type="url" value={form.tautan} onChange={ubah} placeholder="https://..." />

            <button type="submit" disabled={menyimpan}>
                {menyimpan ? 'Menyimpan...' : 'Simpan'}
            </button>
        </form>
    )
}