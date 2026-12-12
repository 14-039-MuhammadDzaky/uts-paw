import { createContext, useContext, useEffect, useState } from "react";

const API_URL = "[http://127.0.0.1:8000](http://127.0.0.1:8000)";
export const KoleksiContext = createContext(null);

// Mengubah format respons API FastAPI -> format komponen React UTS
function mapFromApi(item) {
    return {
        id: item.id,
        judul: item.title,
        title: item.title,
        kategori: item.category?.name || "Umum",
        teknologi: item.description || "",
        deskripsi: item.description || "",
        tahun: item.release_year || 2026,
        tautan: item.image_url || "",
        status: item.stock > 0 ? "Belum Selesai" : "Selesai",
        category_id: item.category_id,
    };
}

// Mencari category_id berdasarkan nama kategori, atau otomatis membuatnya jika belum ada
async function resolveCategoryId(namaKategori) {
    const nama = (namaKategori || "Umum").trim();
    const res = await fetch(`${API_URL}/categories`);
    if (!res.ok) throw new Error("Gagal memuat daftar kategori");
    const categories = await res.json();

    const found = categories.find(
        (c) => c.name.toLowerCase() === nama.toLowerCase()
    );
    if (found) return found.id;

    const slug = nama
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const createRes = await fetch(`${API_URL}/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: nama,
            slug: `${slug}-${Date.now()}`,
            description: `Kategori ${nama}`,
        }),
    });
    if (!createRes.ok) throw new Error("Gagal membuat kategori baru");
    const created = await createRes.json();
    return created.id;
}

export function KoleksiProvider({ children }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    async function ambilData() {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${API_URL}/items`);
            if (!res.ok) throw new Error("Gagal mengambil data dari API");
            const data = await res.json();
            setItems(data.map(mapFromApi));
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        ambilData();
    }, []);

    async function tambahItem(itemBaru) {
        const categoryId = await resolveCategoryId(itemBaru.kategori);
        const payload = {
            title: itemBaru.judul || itemBaru.title,
            description: itemBaru.deskripsi || itemBaru.teknologi || "",
            creator: "Mahasiswa",
            release_year: Number(itemBaru.tahun) || 2026,
            price: 0,
            stock: itemBaru.status === "Selesai" ? 0 : 1,
            image_url: itemBaru.tautan || "",
            category_id: categoryId,
        };

        const res = await fetch(`${API_URL}/items`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Gagal menambah tugas");
        const tersimpan = await res.json();
        const itemTerpetakan = mapFromApi(tersimpan);
        setItems((prev) => [itemTerpetakan, ...prev]);
        return itemTerpetakan;
    }

    async function ubahItem(id, dataBaru) {
        const categoryId = await resolveCategoryId(dataBaru.kategori);
        const payload = {
            title: dataBaru.judul || dataBaru.title,
            description: dataBaru.deskripsi || dataBaru.teknologi || "",
            release_year: Number(dataBaru.tahun) || 2026,
            stock: dataBaru.status === "Selesai" ? 0 : 1,
            image_url: dataBaru.tautan || "",
            category_id: categoryId,
        };

        const res = await fetch(`${API_URL}/items/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Gagal mengubah tugas");
        const diperbarui = await res.json();
        const itemTerpetakan = mapFromApi(diperbarui);
        setItems((prev) =>
            prev.map((it) => (Number(it.id) === Number(id) ? itemTerpetakan : it))
        );
        return itemTerpetakan;
    }

    async function hapusItem(id) {
        const res = await fetch(`${API_URL}/items/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Gagal menghapus tugas");
        setItems((prev) => prev.filter((it) => Number(it.id) !== Number(id)));
    }

    return (
        <KoleksiContext.Provider
            value={{
                items,
                koleksi: items,
                loading,
                error,
                tambah: tambahItem,
                tambahItem,
                ubahItem,
                hapusItem,
                ambilData,
            }}
        >
            {children}
        </KoleksiContext.Provider>
    );
}

export function useKoleksi() {
    const ctx = useContext(KoleksiContext);
    if (!ctx) throw new Error("useKoleksi harus dipakai di dalam <KoleksiProvider>");
    return ctx;
}