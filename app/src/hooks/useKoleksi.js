import { useContext } from "react";
import { KoleksiContext } from "../context/KoleksiProvider.jsx";

export function useKoleksi() {
    const ctx = useContext(KoleksiContext);
    if (!ctx) throw new Error("useKoleksi harus dipakai di dalam <KoleksiProvider>");
    return ctx;
}

export default useKoleksi;