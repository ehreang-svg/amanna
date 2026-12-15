/* ===================== VARIABEL GLOBAL & HELPER ===================== */

let dataSiswaTabungan = [];
let dataSiswaCabutan = [];
let dataSiswaIdentitas = [];
let dataSiswaEdit = [];
let dataSiswaGlobal = [];

function getEl(id) {
    return document.getElementById(id);
}

function getJenjangValue(id) {
    const el = getEl(id);
    return el ? String(el.value || "").trim().toUpperCase() : "";
}

function isiDropdownKelas(selectEl, daftarSiswa, labelDefault = "Pilih Kelas") {
    if (!selectEl) return;
    const nilaiSebelumnya = selectEl.value;
    selectEl.innerHTML = `<option value="">${labelDefault}</option>`;

    const kelasUnik = [...new Set(
        (daftarSiswa || [])
            .map(s => String(s.kelas || "").trim())
            .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, "id"));

    kelasUnik.forEach(k => {
        const opt = document.createElement("option");
        opt.value = k;
        opt.textContent = k;
        selectEl.appendChild(opt);
    });

    if (nilaiSebelumnya && kelasUnik.includes(nilaiSebelumnya)) {
        selectEl.value = nilaiSebelumnya;
    }
}

/* ===================== TABUNGAN SISWA ===================== */

async function loadKelasTabungan() {
    try {
        const res = await fetch(`${TABUNGAN_API}?action=getDataSiswa`);
        const data = await res.json();

        if (!data.status) {
            alert("Gagal memuat data siswa");
            return;
        }

        dataSiswaTabungan = data.data || [];
        isiDropdownKelas(getEl("tabKelas"), dataSiswaTabungan, "Pilih Kelas");

        const tabNamaEl = getEl("tabNama");
        if (tabNamaEl) tabNamaEl.innerHTML = `<option value="">Pilih Nama Siswa</option>`;
    } catch (err) {
        console.error(err);
    }
}

async function simpanTabungan() {
    try {
        const tabNamaEl = getEl("tabNama");
        const tabKelasEl = getEl("tabKelas");
        const tabNominalEl = getEl("tabNominal");

        const nama = (tabNamaEl?.value || "").trim();
        const kelas = (tabKelasEl?.value || "").trim();
        const nominal = Number(tabNominalEl?.value || 0);

        if (!kelas) {
            alert("Pilih kelas terlebih dahulu");
            return;
        }
        if (!nama) {
            alert("Pilih siswa terlebih dahulu");
            return;
        }
        if (!nominal || nominal <= 0) {
            alert("Nominal tabungan tidak valid");
            return;
        }

        const res = await fetch(TABUNGAN_API, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
                action: "inputTabungan",
                nama,
                kelas,
                nominal
            })
        });

        const hasil = await res.json();
        alert(hasil.message);

        if (hasil.status) {
            if (tabNominalEl) tabNominalEl.value = "";
            await loadRekapTabungan();
        }
    } catch (err) {
        console.error(err);
        alert("Gagal menyimpan tabungan");
    }
}

function loadNamaTabungan() {
    const kelas = (getEl("tabKelas")?.value || "").trim();
    const tabNamaEl = getEl("tabNama");
    if (!tabNamaEl) return;

    tabNamaEl.innerHTML = `<option value="">Pilih Nama Siswa</option>`;
    if (!kelas) return;

    const siswa = dataSiswaTabungan
        .filter(s => String(s.kelas || "").trim() === kelas)
        .sort((a, b) => String(a.nama || "").localeCompare(String(b.nama || ""), "id"));

    siswa.forEach(s => {
        if (!s.nama) return;
        const opt = document.createElement("option");
        opt.value = s.nama;
        opt.textContent = s.nama;
        tabNamaEl.appendChild(opt);
    });
}

async function loadFilterKelasTabungan() {
    try {
        const res = await fetch(`${TABUNGAN_API}?action=getDataSiswa`);
        const data = await res.json();
        if (!data.status) return;

        dataSiswaTabungan = data.data || [];
        const filterKelasEl = getEl("filterKelasTabungan");
        isiDropdownKelas(filterKelasEl, dataSiswaTabungan, "Semua Kelas");

        const user = JSON.parse(localStorage.getItem("user") || "{}");
        if ((user.status || "").toLowerCase() === "siswa") {
            if (filterKelasEl) {
                filterKelasEl.innerHTML = `<option value="${user.kelas}">${user.kelas}</option>`;
                filterKelasEl.disabled = true;
            }
            const filterNamaEl = getEl("filterNamaTabungan");
            if (filterNamaEl) {
                filterNamaEl.innerHTML = `<option value="${user.nama}">${user.nama}</option>`;
                filterNamaEl.disabled = true;
            }
            await loadRekapTabungan();
            return;
        }

        loadFilterNamaTabungan();
        await loadRekapTabungan();
    } catch (err) {
        console.error(err);
    }
}

function loadFilterNamaTabungan() {
    const kelas = getEl("filterKelasTabungan")?.value || "";
    const selectNama = getEl("filterNamaTabungan");
    if (!selectNama) return;

    selectNama.innerHTML = '<option value="">Semua Siswa</option>';

    let siswa = [...dataSiswaTabungan];
    if (kelas) {
        siswa = siswa.filter(s => String(s.kelas || "").trim() === String(kelas).trim());
    }

    const namaUnik = [...new Set(siswa.map(s => s.nama).filter(Boolean))]
        .sort((a, b) => String(a).localeCompare(String(b), "id"));

    namaUnik.forEach(nama => {
        const opt = document.createElement("option");
        opt.value = nama;
        opt.textContent = nama;
        selectNama.appendChild(opt);
    });
}

async function loadRekapTabungan() {
    try {
        const user = JSON.parse(localStorage.getItem("user") || "{}");
        let nama = getEl("filterNamaTabungan")?.value || "";
        let kelas = getEl("filterKelasTabungan")?.value || "";
        const bulan = getEl("filterBulanTabungan")?.value || "";
        const tanggal = getEl("filterTanggalTabungan")?.value || "";

        if ((user.status || "").toLowerCase() === "siswa") {
            nama = user.nama;
            kelas = user.kelas;
        }

        const url = `${TABUNGAN_API}?action=getRekapTabungan&nama=${encodeURIComponent(nama)}&kelas=${encodeURIComponent(kelas)}&bulan=${encodeURIComponent(bulan)}&tanggal=${encodeURIComponent(tanggal)}`;
        const res = await fetch(url);
        const data = await res.json();

        if (!data.status) {
            alert(data.message);
            return;
        }

        let total = 0;
        let html = `<table><tr><th>Tanggal</th><th>Nama</th><th>Kelas</th><th>Nominal</th></tr>`;

        (data.data || []).forEach(r => {
            total += Number(r.nominal || 0);
            html += `<tr><td>${r.tanggal}</td><td>${r.nama}</td><td>${r.kelas}</td><td>Rp ${Number(r.nominal || 0).toLocaleString("id-ID")}</td></tr>`;
        });

        html += `<tr><th colspan="3">TOTAL</th><th>Rp ${total.toLocaleString("id-ID")}</th></tr></table>`;
        const box = getEl("rekapTabunganBox");
        if (box) box.innerHTML = html;
    } catch (err) {
        alert(err);
    }
}

/* ===================== EXPORT & CETAK TABUNGAN / KWITANSI ===================== */

async function exportTabunganFilter() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "cm", format: [10, 15] });

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    let nama = getEl("filterNamaTabungan")?.value || "-";
    let kelas = getEl("filterKelasTabungan")?.value || "-";
    const bulanValue = getEl("filterBulanTabungan")?.value || "";
    const tanggalValue = getEl("filterTanggalTabungan")?.value || "";

    if ((user.status || "").toLowerCase() === "siswa") {
        nama = user.nama;
        kelas = user.kelas;
    }

    const res = await fetch(
        `${TABUNGAN_API}?action=getRekapTabungan&nama=${encodeURIComponent(nama)}&kelas=${encodeURIComponent(kelas)}&bulan=${encodeURIComponent(bulanValue)}&tanggal=`
    );
    const data = await res.json();

    if (!data.status || !data.data || data.data.length === 0) {
        alert("Data tidak ditemukan untuk filter ini");
        return;
    }

    let berjalan = 0;
    if (data.saldoAwal) {
        const saldoAwalBersih = String(data.saldoAwal).replace(/[^0-9-]/g, "");
        berjalan = parseFloat(saldoAwalBersih) || 0;
    }

    const transaksiPerHari = {};
    const saldoPerHari = {};

    data.data.forEach(r => {
        const tgl = String(r.tanggal).includes("/")
            ? parseInt(r.tanggal.split("/")[0], 10)
            : new Date(r.tanggal).getDate();
        const nominalBersih = String(r.nominal || "0").replace(/[^0-9-]/g, "");
        const nilaiNominal = parseFloat(nominalBersih) || 0;
        transaksiPerHari[tgl] = (transaksiPerHari[tgl] || 0) + nilaiNominal;
    });

    for (let i = 1; i <= 31; i++) {
        if (transaksiPerHari[i] !== undefined) {
            berjalan += transaksiPerHari[i];
        }
        saldoPerHari[i] = berjalan;
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);

    const yStart = 3.0;
    const rowHeight = 0.32;
    const rightAlign = (text, x, y) => doc.text(text, x, y, { align: "right" });

    const targetTanggal = tanggalValue !== ""
        ? (tanggalValue.includes("-") ? parseInt(tanggalValue.split("-")[2], 10) : parseInt(tanggalValue, 10))
        : null;

    for (let i = 1; i <= 31; i++) {
        if (targetTanggal !== null && i !== targetTanggal) continue;
        if (transaksiPerHari[i] === undefined || transaksiPerHari[i] === 0) continue;

        const nominal = "Rp " + transaksiPerHari[i].toLocaleString("id-ID");
        const saldoTxt = "Rp " + saldoPerHari[i].toLocaleString("id-ID");

        if (i <= 16) {
            const yL = yStart + ((i - 1) * rowHeight);
            rightAlign(nominal, 3.1, yL);
            rightAlign(saldoTxt, 5.7, yL);
        } else {
            const yR = yStart + ((i - 17) * rowHeight);
            rightAlign(nominal, 10.6, yR);
            rightAlign(saldoTxt, 13.2, yR);
        }
    }

    if (
        targetTanggal !== null &&
        (transaksiPerHari[targetTanggal] === undefined || transaksiPerHari[targetTanggal] === 0)
    ) {
        alert(`Tidak ada transaksi pada tanggal ${targetTanggal}`);
        return;
    }

    doc.save(`Buku_Tabungan_Filter_${nama}.pdf`);
}

async function cetakKwitansi() {
    try {
        const namaFilter = getEl("filterNamaTabungan")?.value || "";
        const kelasFilter = getEl("filterKelasTabungan")?.value || "";

        if (!namaFilter || !kelasFilter) {
            alert("Pilih siswa terlebih dahulu");
            return;
        }

        const res = await fetch(
            `${TABUNGAN_API}?action=getKwitansi&nama=${encodeURIComponent(namaFilter)}&kelas=${encodeURIComponent(kelasFilter)}`
        );
        const json = await res.json();

        if (!json.status) {
            alert(json.message);
            return;
        }

        const d = json.data;
        const cleanNumber = (v) => {
            if (v === null || v === undefined || v === "") return 0;
            return Number(String(v).replace(/\./g, "").replace(/,/g, "")) || 0;
        };

        const get = (...keys) => {
            for (const k of keys) {
                if (d[k] !== undefined && d[k] !== null && d[k] !== "") {
                    return cleanNumber(d[k]);
                }
            }
            return 0;
        };

        const nama = d.NAMA || "";
        const kelas = d.KELAS || "";
        const jumlahTabungan = Number(d.JUMLAHTABUNGAN || 0);

        const seragamOR = get("SERAGAMOR", "SERAGAM OR");
        const seragamSekolah = get("SERAGAMSEKOLAH", "SERAGAM SEKOLAH");
        const imtihan = get("IMTIHAN");
        const bsekolah = get("BSEKOLAH", "B SEKOLAH");
        const bon = get("BON");
        const adm = get("ADM");
        const kitab = get("KITAB");
        const wisuda = get("WISUDA");
        const raport = get("RAPORT");
        const infaq = get("INFAQ");
        const renang = get("RENANG");

        const jumlahCabutan =
            seragamOR + seragamSekolah + imtihan + bsekolah +
            bon + adm + kitab + wisuda + raport + infaq + renang;
        const sisaTabungan = jumlahTabungan - jumlahCabutan;

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a6" });
        const pageW = doc.internal.pageSize.getWidth();
        let y = 10;

        doc.setDrawColor(0);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, pageW - 10, 18);

        doc.setFont("courier", "bold");
        doc.setFontSize(12);
        doc.text("KWITANSI TABUNGAN SISWA", pageW / 2, 12, { align: "center" });

        doc.setFontSize(8);
        doc.text("YAYASAN AMANNA", pageW / 2, 17, { align: "center" });

        y = 28;
        doc.setFontSize(9);
        doc.setFont("courier", "normal");
        doc.text("Nama", 6, y);
        doc.text(": " + nama, 22, y);

        y += 5;
        doc.text("Kelas", 6, y);
        doc.text(": " + kelas, 22, y);

        y += 6;
        doc.line(5, y, pageW - 5, y);
        y += 6;

        const drawRow = (label, value, bold = false) => {
            doc.setFont("courier", bold ? "bold" : "normal");
            doc.text(label, 6, y);
            doc.text(": Rp " + Number(value).toLocaleString("id-ID"), pageW - 6, y, { align: "right" });
            y += 5;
        };

        drawRow("Jumlah Tabungan", jumlahTabungan);
        drawRow("Seragam Polisi + OR", seragamOR);
        drawRow("Seragam Sekolah", seragamSekolah);
        drawRow("Imtihan", imtihan);
        drawRow("B. Sekolah", bsekolah);
        drawRow("BON", bon);
        drawRow("ADM", adm);
        drawRow("Kitab", kitab);
        drawRow("Wisuda", wisuda);
        drawRow("Raport", raport);
        drawRow("Infaq", infaq);
        drawRow("Renang", renang);

        doc.line(5, y, pageW - 5, y);
        y += 6;

        drawRow("Jumlah Cabutan", jumlahCabutan, true);
        drawRow("Sisa Tabungan", sisaTabungan, true);

        doc.setFontSize(7);
        doc.text(
            "Dicetak otomatis oleh sistem Yayasan Amanna",
            pageW / 2,
            doc.internal.pageSize.getHeight() - 6,
            { align: "center" }
        );

        doc.save("Kwitansi_" + nama.replace(/\s+/g, "_") + ".pdf");
    } catch (err) {
        console.error(err);
        alert(err);
    }
}

async function exportBukuTabungan() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "cm", format: [10, 15] });

    const nama = getEl("filterNamaTabungan")?.value || "-";
    const kelas = getEl("filterKelasTabungan")?.value || "-";
    const bulanValue = getEl("filterBulanTabungan")?.value || "";
    const namaBulan = {
        "01": "Januari", "02": "Februari", "03": "Maret", "04": "April",
        "05": "Mei", "06": "Juni", "07": "Juli", "08": "Agustus",
        "09": "September", "10": "Oktober", "11": "November", "12": "Desember"
    };
    const bulanText = namaBulan[bulanValue] || "Semua Bulan";

    const res = await fetch(
        `${TABUNGAN_API}?action=getRekapTabungan&nama=${encodeURIComponent(nama)}&kelas=${encodeURIComponent(kelas)}&bulan=${encodeURIComponent(bulanValue)}`
    );
    const data = await res.json();

    if (!data.status) {
        alert("Data tidak ditemukan");
        return;
    }

    const transaksi = {};
    (data.data || []).forEach(r => {
        const tgl = String(r.tanggal).includes("/")
            ? parseInt(r.tanggal.split("/")[0], 10)
            : new Date(r.tanggal).getDate();
        transaksi[tgl] = (transaksi[tgl] || 0) + Number(r.nominal || 0);
    });

    const saldoPerHari = {};
    let saldo = 0;
    for (let i = 1; i <= 31; i++) {
        if (transaksi[i]) {
            saldo += transaksi[i];
            saldoPerHari[i] = saldo;
        } else {
            saldoPerHari[i] = null;
        }
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("YAYASAN AMANNA", 7.5, 0.8, { align: "center" });

    doc.setFontSize(8);
    doc.text("BUKU TABUNGAN SISWA", 7.5, 1.2, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.text(`Nama  : ${nama}`, 0.6, 1.8);
    doc.text(`Kelas : ${kelas}`, 0.6, 2.2);
    doc.text(`Bulan : ${bulanText}`, 0.6, 2.6);

    doc.setDrawColor(210);
    doc.setLineWidth(0.004);
    const yStart = 3.0;
    doc.rect(0.5, yStart, 14, 6.6);

    const mid = 7.5;
    doc.line(mid, yStart, mid, yStart + 6.6);
    doc.line(1.3, yStart, 1.3, yStart + 6.6);
    doc.line(3.2, yStart, 3.2, yStart + 6.6);
    doc.line(5.8, yStart, 5.8, yStart + 6.6);
    doc.line(8.8, yStart, 8.8, yStart + 6.6);
    doc.line(10.7, yStart, 10.7, yStart + 6.6);
    doc.line(13.3, yStart, 13.3, yStart + 6.6);

    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.text("TGL", 0.7, yStart + 0.4);
    doc.text("SETOR", 2.0, yStart + 0.4);
    doc.text("SALDO", 4.5, yStart + 0.4);
    doc.text("TGL", 8.2, yStart + 0.4);
    doc.text("SETOR", 9.5, yStart + 0.4);
    doc.text("SALDO", 12.0, yStart + 0.4);
    doc.line(0.5, yStart + 0.6, 14.5, yStart + 0.6);

    doc.setFont("helvetica", "normal");
    let yL = yStart + 1.0;
    let yR = yStart + 1.0;
    const rightAlign = (text, x, y) => doc.text(text, x, y, { align: "right" });

    for (let i = 1; i <= 31; i++) {
        const nominal = transaksi[i] ? "Rp " + transaksi[i].toLocaleString("id-ID") : "";
        const saldoTxt = saldoPerHari[i] !== null ? "Rp " + saldoPerHari[i].toLocaleString("id-ID") : "";

        if (i <= 16) {
            doc.text(String(i), 0.7, yL);
            rightAlign(nominal, 3.1, yL);
            rightAlign(saldoTxt, 5.7, yL);
            yL += 0.32;
        } else {
            doc.text(String(i), 8.2, yR);
            rightAlign(nominal, 10.6, yR);
            rightAlign(saldoTxt, 13.2, yR);
            yR += 0.32;
        }
    }

    doc.rect(0.5, 9.0, 14, 0.7);
    doc.setFont("helvetica", "bold");
    doc.text("Petugas", 2.2, 10.2);
    doc.text("Orang Tua", 10.7, 10.2);
    doc.line(1.5, 11.0, 4.5, 11.0);
    doc.line(9.8, 11.0, 13.0, 11.0);

    doc.save(`Buku_Tabungan_${nama}.pdf`);
}

/* ===================== CABUTAN TABUNGAN ===================== */

async function loadKelasCabutan() {
    try {
        const res = await fetch(`${TABUNGAN_API}?action=getDataSiswa`);
        const result = await res.json();

        if (!result.status) {
            alert("Gagal memuat data siswa");
            return;
        }

        dataSiswaCabutan = result.data || [];
        isiDropdownKelas(getEl("cabKelas"), dataSiswaCabutan, "Pilih Kelas");

        const cabNama = getEl("cabNama");
        if (cabNama) cabNama.innerHTML = `<option value="">Pilih Nama Siswa</option>`;
    } catch (err) {
        console.error(err);
        alert(err);
    }
}

function loadNamaCabutan() {
    const kelas = getEl("cabKelas")?.value || "";
    const cabNama = getEl("cabNama");
    if (!cabNama) return;

    cabNama.innerHTML = `<option value="">Pilih Nama Siswa</option>`;
    const daftar = dataSiswaCabutan.filter(x => String(x.kelas || "").trim() === String(kelas).trim());

    daftar.forEach(siswa => {
        const opt = document.createElement("option");
        opt.value = siswa.nama;
        opt.textContent = siswa.nama;
        cabNama.appendChild(opt);
    });
}

async function simpanCabutan() {
    try {
        const payload = {
            action: "inputCabutan",
            nama: getEl("cabNama")?.value || "",
            kelas: getEl("cabKelas")?.value || "",
            jenis: getEl("cabJenis")?.value || "",
            nominal: Number(getEl("cabNominal")?.value || 0)
        };

        if (!payload.nama) {
            alert("Pilih nama siswa.");
            return;
        }

        const res = await fetch(TABUNGAN_API, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload)
        });

        const hasil = await res.json();
        alert(hasil.message);

        if (hasil.status) {
            const cabNominal = getEl("cabNominal");
            if (cabNominal) cabNominal.value = 0;
        }
    } catch (err) {
        console.error(err);
        alert(err);
    }
}

/* ===================== IDENTITAS SISWA (TAMBAH, EDIT, CETAK, KARTU) ===================== */

async function simpanIdentitasSiswa() {
    try {
        const jenjang = getJenjangValue("iJenjang");
        if (!jenjang) {
            alert("Pilih Jenjang (RA / MADRASAH) terlebih dahulu");
            return;
        }

        const fotoInput = getEl("iFoto");
        const fotoFile = fotoInput?.files?.[0];
        let fotoBase64 = "";

        if (fotoFile) {
            fotoBase64 = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve(e.target.result);
                reader.readAsDataURL(fotoFile);
            });
        }

        const data = {
            jenjang,
            namaPanggilan: getEl("iNamaPanggilan")?.value || "",
            nama: getEl("iNama")?.value || "",
            kelas: getEl("iKelas")?.value || "",
            nik: getEl("iNik")?.value || "",
            nisn: getEl("iNisn")?.value || "",
            jenisKelamin: getEl("iGender")?.value || "",
            ttl: getEl("iTTL")?.value || "",
            agama: getEl("iAgama")?.value || "",
            anakKe: getEl("iAnakKe")?.value || "",
            tahunMasuk: getEl("iTahunMasuk")?.value || "",
            namaAyah: getEl("iAyah")?.value || "",
            namaIbu: getEl("iIbu")?.value || "",
            pekerjaanAyah: getEl("iKerjaAyah")?.value || "",
            pekerjaanIbu: getEl("iKerjaIbu")?.value || "",
            desa: getEl("iDesa")?.value || "",
            kecamatan: getEl("iKecamatan")?.value || "",
            kabupaten: getEl("iKabupaten")?.value || "",
            provinsi: getEl("iProvinsi")?.value || "",
            kodePos: getEl("iKodePos")?.value || "",
            foto: fotoBase64
        };

        const res = await fetch(TABUNGAN_API, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
                action: "simpanIdentitasSiswa",
                data
            })
        });

        const hasil = await res.json();
        alert(hasil.message || "Data berhasil disimpan");

        [
            "iJenjang", "iNamaPanggilan", "iNama", "iKelas", "iNik", "iNisn",
            "iGender", "iTTL", "iAgama", "iAnakKe", "iTahunMasuk", "iAyah",
            "iIbu", "iKerjaAyah", "iKerjaIbu", "iDesa", "iKecamatan",
            "iKabupaten", "iProvinsi", "iKodePos"
        ].forEach(id => {
            const el = getEl(id);
            if (!el) return;
            if (el.tagName === "SELECT") {
                el.selectedIndex = 0;
            } else {
                el.value = "";
            }
        });

        if (fotoInput) fotoInput.value = "";
    } catch (err) {
        console.error(err);
        alert("Terjadi kesalahan: " + err);
    }
}

async function exportIdentitasSiswa(nama, kelas, jenjang = "") {
    try {
        const res = await fetch(
            `${TABUNGAN_API}?action=exportIdentitasSiswa&nama=${encodeURIComponent(nama)}&kelas=${encodeURIComponent(kelas)}&jenjang=${encodeURIComponent(jenjang)}`
        );
        const data = await res.json();

        if (!data.status) {
            alert(data.message);
            return;
        }

        const bytes = atob(data.pdfBase64);
        const buffer = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i++) {
            buffer[i] = bytes.charCodeAt(i);
        }

        const blob = new Blob([buffer], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = data.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (err) {
        alert(err);
    }
}

async function exportIdentitasDipilih() {
    const nama = getEl("filterNamaIdentitas")?.value || "";
    const kelas = getEl("filterKelasIdentitas")?.value || "";
    const jenjang = getJenjangValue("filterJenjangIdentitas");

    if (!nama || !kelas) {
        alert("Pilih kelas dan nama siswa terlebih dahulu.");
        return;
    }

    await exportIdentitasSiswa(nama, kelas, jenjang);
}

async function loadDataIdentitas() {
    try {
        const res = await fetch(`${TABUNGAN_API}?action=getDataSiswa`);
        const result = await res.json();

        dataSiswaIdentitas = result.data || [];
        isiDropdownKelas(getEl("filterKelasIdentitas"), dataSiswaIdentitas, "Pilih Kelas");

        const namaSelect = getEl("filterNamaIdentitas");
        if (namaSelect) namaSelect.innerHTML = `<option value="">Pilih Nama Siswa</option>`;
    } catch (err) {
        console.error("Gagal memuat data identitas:", err);
    }
}

function loadNamaIdentitas() {
    const kelas = getEl("filterKelasIdentitas")?.value || "";
    const jenjang = getJenjangValue("filterJenjangIdentitas");
    const namaSelect = getEl("filterNamaIdentitas");
    if (!namaSelect) return;

    namaSelect.innerHTML = `<option value="">Pilih Nama Siswa</option>`;

    const hasil = dataSiswaIdentitas.filter(s => {
        const cocokKelas = !kelas || String(s.kelas || "").trim() === String(kelas).trim();
        const cocokJenjang = !jenjang || String(s.jenjang || "").trim().toUpperCase() === jenjang;
        return cocokKelas && cocokJenjang;
    });

    hasil
        .sort((a, b) => String(a.nama || "").localeCompare(String(b.nama || ""), "id"))
        .forEach(s => {
            const opt = document.createElement("option");
            opt.value = s.nama;
            opt.textContent = s.nama;
            namaSelect.appendChild(opt);
        });
}

async function loadKartuSiswa(nama, kelas) {
    const res = await fetch(
        `${TABUNGAN_API}?action=getKartuSiswa&nama=${encodeURIComponent(nama)}&kelas=${encodeURIComponent(kelas)}`
    );
    const json = await res.json();

    if (!json.status) {
        alert(json.message);
        return;
    }

    const d = json.data;
    if (getEl("out-nama")) getEl("out-nama").textContent = ": " + (d.nama || "");
    if (getEl("out-nik")) getEl("out-nik").textContent = ": " + (d.nik || "");
    if (getEl("out-ttl")) getEl("out-ttl").textContent = ": " + (d.ttl || "");
    if (getEl("out-ayah")) getEl("out-ayah").textContent = ": " + (d.namaAyah || "");

    if (d.foto && getEl("card-photo")) {
        const foto = getEl("card-photo");
        foto.style.backgroundImage = `url(${d.foto})`;
        foto.textContent = "";
    }
}

async function exportKartuSiswa() {
    const nama = getEl("filterNamaIdentitas")?.value || "";
    const kelas = getEl("filterKelasIdentitas")?.value || "";

    if (!nama || !kelas) {
        alert("Pilih kelas dan nama siswa terlebih dahulu.");
        return;
    }

    const res = await fetch(
        `${TABUNGAN_API}?action=exportKartuSiswa&nama=${encodeURIComponent(nama)}&kelas=${encodeURIComponent(kelas)}`
    );
    const json = await res.json();

    if (!json.status) {
        alert(json.message);
        return;
    }

    window.open(json.pdfUrl, "_blank");
}

async function exportKartuKelas() {
    const kelas = getEl("filterKelasIdentitas")?.value || "";

    if (!kelas) {
        alert("Pilih kelas terlebih dahulu.");
        return;
    }

    if (!confirm(`Cetak seluruh kartu siswa kelas ${kelas} ?`)) return;

    const res = await fetch(
        `${TABUNGAN_API}?action=exportKartuKelas&kelas=${encodeURIComponent(kelas)}`
    );
    const json = await res.json();

    if (!json.status) {
        alert(json.message);
        return;
    }

    alert(`Berhasil membuat ${json.jumlahSiswa} kartu siswa.`);
    window.open(json.pdfUrl, "_blank");
}

async function updateIdentitasSiswa() {
    try {
        const fotoInput = getEl("editFoto");
        const file = fotoInput?.files?.[0] || null;
        let foto = "";

        if (file) {
            foto = await compressImage(file);
        }

        const jenjang = getJenjangValue("editJenjang");
        const nama = (getEl("editNama")?.value || "").trim();
        const kelas = (getEl("editKelas")?.value || "").trim();

        if (!jenjang) {
            alert("Jenjang (RA / MADRASAH) wajib dipilih");
            return;
        }
        if (!nama) {
            alert("Nama siswa wajib diisi");
            return;
        }
        if (!kelas) {
            alert("Kelas wajib diisi");
            return;
        }

        const data = {
            jenjang,
            namaPanggilan: getEl("editNamaPanggilan")?.value || "",
            nama,
            kelas,
            nik: getEl("editNik")?.value || "",
            nisn: getEl("editNisn")?.value || "",
            jenisKelamin: getEl("editGender")?.value || "",
            ttl: getEl("editTTL")?.value || "",
            agama: getEl("editAgama")?.value || "",
            anakKe: getEl("editAnakKe")?.value || "",
            tahunMasuk: getEl("editTahunMasuk")?.value || "",
            namaAyah: getEl("editAyah")?.value || "",
            namaIbu: getEl("editIbu")?.value || "",
            pekerjaanAyah: getEl("editKerjaAyah")?.value || "",
            pekerjaanIbu: getEl("editKerjaIbu")?.value || "",
            desa: getEl("editDesa")?.value || "",
            kecamatan: getEl("editKecamatan")?.value || "",
            kabupaten: getEl("editKabupaten")?.value || "",
            provinsi: getEl("editProvinsi")?.value || "",
            kodePos: getEl("editKodePos")?.value || "",
            foto
        };

        const bodyData = JSON.stringify({
            action: "updateIdentitasSiswa",
            data
        });

        const res = await fetch(TABUNGAN_API, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: bodyData
        });

        const json = await res.json();

        if (!json.status) {
            alert(json.message || "Gagal memperbarui data");
            return;
        }

        alert("Data berhasil diperbarui");

        if (fotoInput) fotoInput.value = "";
        await loadKelasEditIdentitas();
    } catch (err) {
        console.error("Update Identitas Error:", err);
        alert("Terjadi kesalahan : " + err.message);
    }
}

async function loadKelasEditIdentitas() {
    try {
        const res = await fetch(`${TABUNGAN_API}?action=getDataSiswa`);
        const result = await res.json();

        if (!result.status) {
            alert("Gagal memuat data siswa");
            return;
        }

        dataSiswaEdit = result.data || [];
        isiDropdownKelas(getEl("editFilterKelas"), dataSiswaEdit, "Pilih Kelas");
    } catch (err) {
        console.error(err);
        alert("Gagal memuat data kelas");
    }
}

function loadNamaEditIdentitas() {
    const kelas = getEl("editFilterKelas")?.value || "";
    const jenjang = getJenjangValue("editFilterJenjang");
    const namaSelect = getEl("editFilterNama");
    if (!namaSelect) return;

    namaSelect.innerHTML = `<option value="">Pilih Nama</option>`;
    if (!Array.isArray(dataSiswaEdit)) return;

    const filtered = dataSiswaEdit.filter(siswa => {
        const cocokKelas = !kelas || String(siswa.kelas || "").trim().toLowerCase() === String(kelas).trim().toLowerCase();
        const cocokJenjang = !jenjang || String(siswa.jenjang || "").trim().toUpperCase() === jenjang;
        return cocokKelas && cocokJenjang;
    });

    filtered
        .sort((a, b) => String(a.nama || "").localeCompare(String(b.nama || ""), "id"))
        .forEach(siswa => {
            const opt = document.createElement("option");
            opt.value = siswa.nama;
            opt.textContent = siswa.nama;
            namaSelect.appendChild(opt);
        });
}

function loadEditIdentitas() {
    const nama = getEl("editFilterNama")?.value || "";
    const kelas = getEl("editFilterKelas")?.value || "";

    const siswa = dataSiswaEdit.find(s =>
        String(s.nama || "").trim().toLowerCase() === String(nama).trim().toLowerCase() &&
        (!kelas || String(s.kelas || "").trim().toLowerCase() === String(kelas).trim().toLowerCase())
    );

    if (!siswa) {
        alert("Data tidak ditemukan");
        return;
    }

    fillEditForm(siswa);
}

function fillEditForm(siswa) {
    const map = {
        jenjang: "editJenjang",
        namaPanggilan: "editNamaPanggilan",
        nama: "editNama",
        kelas: "editKelas",
        nik: "editNik",
        nisn: "editNisn",
        jenisKelamin: "editGender",
        ttl: "editTTL",
        agama: "editAgama",
        anakKe: "editAnakKe",
        tahunMasuk: "editTahunMasuk",
        namaAyah: "editAyah",
        namaIbu: "editIbu",
        pekerjaanAyah: "editKerjaAyah",
        pekerjaanIbu: "editKerjaIbu",
        desa: "editDesa",
        kecamatan: "editKecamatan",
        kabupaten: "editKabupaten",
        provinsi: "editProvinsi",
        kodePos: "editKodePos"
    };

    Object.keys(map).forEach(key => {
        const el = getEl(map[key]);
        if (el) el.value = siswa[key] || "";
    });

    if (siswa.foto && getEl("previewFotoEdit")) {
        getEl("previewFotoEdit").src = siswa.foto;
    }
}

async function compressImage(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement("canvas");
                const MAX_WIDTH = 500;
                let width = img.width;
                let height = img.height;

                if (width > MAX_WIDTH) {
                    height = height * (MAX_WIDTH / width);
                    width = MAX_WIDTH;
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/jpeg", 0.6));
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

/* ===================== HALAMAN TABEL DATA SISWA ===================== */

async function loadDataSiswaPage() {
    try {
        const res = await fetch(`${TABUNGAN_API}?action=getDataSiswa`);
        const result = await res.json();

        if (!result.status) {
            alert(result.message || "Gagal memuat data siswa");
            return;
        }

        dataSiswaGlobal = result.data || [];
        renderDataSiswa(dataSiswaGlobal);
        isiDropdownKelas(getEl("filterKelasData"), dataSiswaGlobal, "📚 Semua Kelas");
    } catch (err) {
        console.error(err);
        alert("Error : " + err);
    }
}

function renderDataSiswa(data) {
    const tbody = getEl("tbodySiswa");
    if (!tbody) return;
    tbody.innerHTML = "";

    (data || []).forEach((s, i) => {
        tbody.innerHTML += `
            <tr
                style="cursor:pointer"
                onclick="pilihSiswa(
                    '${encodeURIComponent(s.nama || "")}',
                    '${encodeURIComponent(s.kelas || "")}'
                )"
            >
                <td>${i + 1}</td>
                <td>
                    ${
                        s.foto
                        ? `<img src="${s.foto}" style="width:50px;height:50px;border-radius:50%;object-fit:cover;">`
                        : "📷"
                    }
                </td>
                <td><strong>${s.jenjang || "-"}</strong></td>
                <td>${s.namaPanggilan || ""}</td>
                <td>${s.nama || ""}</td>
                <td>${s.kelas || ""}</td>
                <td>${s.nik || ""}</td>
                <td>${s.nisn || ""}</td>
                <td>${s.jenisKelamin || ""}</td>
                <td>${s.ttl || ""}</td>
                <td>${s.agama || ""}</td>
                <td>${s.anakKe || ""}</td>
                <td>${s.tahunMasuk || ""}</td>
                <td>${s.namaAyah || ""}</td>
                <td>${s.namaIbu || ""}</td>
                <td>${s.pekerjaanAyah || ""}</td>
                <td>${s.pekerjaanIbu || ""}</td>
                <td>${s.desa || ""}</td>
                <td>${s.kecamatan || ""}</td>
                <td>${s.kabupaten || ""}</td>
                <td>${s.provinsi || ""}</td>
                <td>${s.kodePos || ""}</td>
            </tr>
        `;
    });
}

function filterSiswa() {
    const kelas = getEl("filterKelasData")?.value || "";
    const jenjang = getJenjangValue("filterJenjangData");

    let hasil = [...dataSiswaGlobal];

    if (kelas) {
        hasil = hasil.filter(s => String(s.kelas || "").trim() === kelas);
    }

    if (jenjang) {
        hasil = hasil.filter(s => String(s.jenjang || "").trim().toUpperCase() === jenjang);
    }

    renderDataSiswa(hasil);
}

function tutupModalSiswa() {
    const modal = getEl("modalSiswa");
    if (!modal) return;
    modal.style.display = "none";
    modal.classList.add("hidden");
}

function inputSiswa() {
    bukaHalamanIdentitas("identitasPage");
    tutupModalSiswa();
}

function editSiswa() {
    bukaHalamanIdentitas("editIdentitasPage");
    if (typeof loadDataEdit === "function" && typeof selectedNama !== "undefined" && typeof selectedKelas !== "undefined") {
        loadDataEdit(selectedNama, selectedKelas);
    }
    tutupModalSiswa();
}

function printSiswa() {
    if (typeof exportIdentitas === "function" && typeof selectedNama !== "undefined" && typeof selectedKelas !== "undefined") {
        exportIdentitas(selectedNama, selectedKelas);
    }
    tutupModalSiswa();
}

/* ===================== AUTO-SYNC HALAMAN & EVENT ===================== */

async function syncHalamanIdentitas(pageId) {
    const target = String(pageId || "").trim();
    if (target === "dataSiswaPage") {
        await loadDataSiswaPage();
    } else if (target === "exportIdentitasPage") {
        await loadDataIdentitas();
    } else if (target === "editIdentitasPage") {
        await loadKelasEditIdentitas();
        const namaSelect = getEl("editFilterNama");
        if (namaSelect) namaSelect.innerHTML = `<option value="">Pilih Nama</option>`;
    }
}

function bukaHalamanIdentitas(pageId) {
    if (typeof show === "function") {
        show(pageId);
    } else if (typeof nav === "function") {
        nav(pageId);
    } else {
        document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
        const targetEl = getEl(pageId);
        if (targetEl) targetEl.classList.remove("hidden");
    }
    syncHalamanIdentitas(pageId);
}

function bungkusFungsiNavigasi() {
    ["show", "nav"].forEach((fnName) => {
        const fn = window[fnName];
        if (typeof fn === "function" && !fn._identitasWrapped) {
            const wrapped = function(pageId, ...rest) {
                const output = fn.apply(this, [pageId, ...rest]);
                syncHalamanIdentitas(pageId);
                return output;
            };
            wrapped._identitasWrapped = true;
            window[fnName] = wrapped;
        }
    });
}

bungkusFungsiNavigasi();

document.addEventListener("DOMContentLoaded", async () => {
    bungkusFungsiNavigasi();

    const elFilterKelasIdentitas = getEl("filterKelasIdentitas");
    const elFilterJenjangIdentitas = getEl("filterJenjangIdentitas");
    const elEditFilterKelas = getEl("editFilterKelas");
    const elEditFilterJenjang = getEl("editFilterJenjang");

    if (elFilterKelasIdentitas) {
        await loadDataIdentitas();
        elFilterKelasIdentitas.addEventListener("change", loadNamaIdentitas);
    }

    if (elFilterJenjangIdentitas) {
        elFilterJenjangIdentitas.addEventListener("change", loadNamaIdentitas);
    }

    if (elEditFilterKelas) {
        await loadKelasEditIdentitas();
        elEditFilterKelas.addEventListener("change", loadNamaEditIdentitas);
    }

    if (elEditFilterJenjang) {
        elEditFilterJenjang.addEventListener("change", loadNamaEditIdentitas);
    }
});
