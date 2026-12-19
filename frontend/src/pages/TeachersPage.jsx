import { useState, useEffect, useCallback } from 'react';
import { 
  Users, 
  Download, 
  Upload, 
  Plus, 
  Search,
  MoreVertical,
  Trash2,
  Printer,
  UserSquare,
  Edit2,
  X
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import QRCode from 'qrcode';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import { getBaseUrl } from '../utils/api';
import fallbackPersonnel from '../data/fallbackPersonnel.json';

const TeachersPage = () => {
  const navigate = useNavigate();
  const [teachers, setTeachers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Add Teacher State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTeacher, setNewTeacher] = useState({
    name: '',
    nip: '',
    role: ''
  });

  // Edit Teacher State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editTeacher, setEditTeacher] = useState(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [previewQrTeacher, setPreviewQrTeacher] = useState(null);

  const fetchTeachers = useCallback(async () => {
    try {
      setIsLoading(true);
      const baseUrl = getBaseUrl();
      const res = await fetch(`${baseUrl}/api/dashboard/teachers`, {
        signal: AbortSignal.timeout(4000)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setTeachers(data);
        setUsingFallback(false);
      } else {
        throw new Error('Format data tidak valid');
      }
    } catch (error) {
      console.warn("Backend tidak terjangkau, menampilkan data guru lokal:", error);
      setTeachers(fallbackPersonnel.teachers);
      setUsingFallback(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  const handleDownloadTeacherQr = async (teacher) => {
    try {
      const code = teacher.qr_code || teacher.nip || String(teacher.id);
      const dataUrl = await QRCode.toDataURL(String(code), {
        width: 400,
        margin: 2,
        errorCorrectionLevel: 'H'
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `QR_Guru_${teacher.nip}_${(teacher.name || 'Guru').replace(/[^a-zA-Z0-9]/g, '_')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error("Gagal download QR guru:", err);
      alert("Gagal mengunduh QR Code guru.");
    }
  };

  const filteredTeachers = teachers.filter(t => 
    (t.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
    (t.nip || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.role || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddTeacher = async (e) => {
    e.preventDefault();
    try {
      const baseUrl = getBaseUrl();
      const res = await fetch(`${baseUrl}/api/dashboard/teachers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTeacher),
      });
      const data = await res.json();
      if (data.success) {
        alert("Guru berhasil ditambahkan!");
        setIsAddModalOpen(false);
        setNewTeacher({ name: '', nip: '', role: '' });
        fetchTeachers();
      } else {
        alert(data.error || "Gagal menambah guru.");
      }
    } catch (err) {
      console.error(err);
      if (err.message.includes('fetch') || err.name === 'TypeError') {
        alert("Gagal terhubung ke server backend! Pastikan server backend lokal Anda sudah dinyalakan di port 3001.");
      } else {
        alert("Terjadi kesalahan sistem saat menyimpan data.");
      }
    }
  };

  const openEditModal = (teacher) => {
    setEditTeacher({
      id: teacher.id,
      name: teacher.name,
      nip: teacher.nip,
      role: teacher.role
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateTeacher = async (e) => {
    e.preventDefault();
    try {
      const baseUrl = getBaseUrl();
      const res = await fetch(`${baseUrl}/api/dashboard/teachers/${editTeacher.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editTeacher),
      });
      const data = await res.json();
      if (data.success) {
        setIsEditModalOpen(false);
        setEditTeacher(null);
        fetchTeachers();
      } else {
        alert(data.error || "Gagal mengupdate data.");
      }
    } catch (err) {
      console.error(err);
      if (err.message.includes('fetch') || err.name === 'TypeError') {
        alert("Gagal terhubung ke server backend! Pastikan server backend lokal Anda sudah dinyalakan di port 3001.");
      } else {
        alert("Terjadi kesalahan sistem saat update data.");
      }
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Yakin ingin menghapus data ${name}?`)) return;
    try {
      const baseUrl = getBaseUrl();
      const res = await fetch(`${baseUrl}/api/dashboard/teachers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchTeachers();
      } else {
        alert("Gagal menghapus data.");
      }
    } catch (error) {
      console.error(error);
      if (error.message.includes('fetch') || error.name === 'TypeError') {
        alert("Gagal terhubung ke server backend! Pastikan server backend lokal Anda sudah dinyalakan di port 3001.");
      } else {
        alert("Gagal menghapus data");
      }
    }
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      { name: 'Bpk. Ahmad Syafiq', nip: '198203001', role: 'Guru Mapel' },
      { name: 'Ibu Siti Khadijah', nip: '198504002', role: 'Wali Kelas' },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Guru");
    XLSX.writeFile(wb, "Template_Data_Guru.xlsx");
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validasi tipe file
    const fileType = file.name.split('.').pop().toLowerCase();
    if (fileType !== 'xlsx' && fileType !== 'xls') {
      alert("Format file tidak didukung! Mohon upload file Excel (.xlsx atau .xls).");
      return;
    }

    // Validasi ukuran file (maksimal 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert("Ukuran file terlalu besar! Maksimal ukuran file adalah 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);

        if (data.length === 0) {
          alert("File Excel kosong atau format tidak sesuai.");
          return;
        }

        // Petakan header kolom bahasa Indonesia / Inggris secara fleksibel
        const mappedTeachers = data.map(item => {
          const name = item.name || item.Name || item.nama || item.Nama || item.NAMA || '';
          const nip = String(item.nip || item.Nip || item.NIP || item.nip_guru || item.Nip_Guru || item.NIP_GURU || item.code || item.Code || item.CODE || '');
          const role = item.role || item.Role || item.ROLE || item.jabatan || item.Jabatan || item.JABATAN || item.kategori || item.Kategori || item.KATEGORI || 'Guru Mapel';
          
          return {
            name: String(name).trim(),
            nip: String(nip).trim(),
            role: String(role).trim()
          };
        });

        // Filter data guru yang valid (harus memiliki Nama dan NIP)
        const validTeachers = mappedTeachers.filter(t => t.name && t.nip);

        if (validTeachers.length === 0) {
          alert("Tidak ada data guru valid ditemukan! Pastikan file Excel Anda memiliki kolom Nama dan NIP yang terisi.");
          return;
        }

        // Send to backend
        const baseUrl = getBaseUrl();
        const res = await fetch(`${baseUrl}/api/dashboard/teachers/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ teachers: validTeachers }),
        });

        const result = await res.json();
        if (result.success) {
          alert(`Berhasil mengimport ${result.count} data guru baru!`);
          fetchTeachers();
        } else {
          alert(result.error || "Gagal mengimport data.");
        }
      } catch (error) {
        console.error(error);
        if (error.message.includes('fetch') || error.name === 'TypeError') {
          alert("Gagal terhubung ke server backend! Pastikan server backend lokal Anda sudah dinyalakan di port 3001.");
        } else {
          alert("Terjadi kesalahan saat memproses file Excel. Pastikan format sesuai template.");
        }
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = ''; // Reset input
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-[#2B3674]">Data Guru</h1>
            <p className="text-gray-400 text-sm mt-1">Kelola data master guru dan generate QR Code</p>
          </div>
          
          <div className="flex items-center gap-3">
            <button onClick={handleDownloadTemplate} className="flex items-center gap-2 bg-white text-gray-600 px-4 py-2.5 rounded-xl text-xs font-bold border border-gray-100 shadow-sm hover:bg-gray-50 transition-all">
              <Download className="w-4 h-4" /> Template
            </button>
            <label className="flex items-center gap-2 bg-white text-emerald-500 px-4 py-2.5 rounded-xl text-xs font-bold border border-gray-100 shadow-sm hover:bg-emerald-50 transition-all cursor-pointer">
              <Upload className="w-4 h-4" /> Upload Excel
              <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleFileUpload} />
            </label>
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 bg-[#1B31BB] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-lg shadow-blue-900/20 hover:bg-blue-800 transition-all"
            >
              <Plus className="w-4 h-4" /> Tambah Guru
            </button>
          </div>
        </div>

        {/* Search and Table Card */}
        <div className="admin-card p-8">
          <div className="flex justify-between items-center mb-8">
            <div className="relative w-96">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Cari nama, NIP, atau jabatan..." 
                className="w-full pl-12 pr-4 py-3 bg-[#F4F7FE] border-none rounded-2xl text-sm focus:ring-2 focus:ring-blue-500 transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-3">
              {usingFallback && (
                <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-[10px] font-bold">
                  Mode Offline (Data Lokal)
                </span>
              )}
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                TOTAL: <span className="text-[#2B3674]">{filteredTeachers.length} GURU</span>
              </p>
            </div>
          </div>

          <div className="overflow-x-auto min-h-[300px]">
            {isLoading ? (
              <div className="flex items-center justify-center h-64 text-gray-400 italic">Memuat data...</div>
            ) : filteredTeachers.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
                  <UserSquare className="w-10 h-10" />
                </div>
                <p className="text-gray-400 text-sm italic">Tidak ada data guru ditemukan</p>
              </div>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] text-gray-400 font-bold uppercase tracking-widest border-b border-gray-50">
                    <th className="pb-4 px-2">NAMA</th>
                    <th className="pb-4 px-2">NIP</th>
                    <th className="pb-4 px-2">JABATAN / KATEGORI</th>
                    <th className="pb-4 px-2 text-center">BARCODE / QR</th>
                    <th className="pb-4 px-2 text-right">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredTeachers.map((teacher) => (
                    <tr key={teacher.id || teacher.nip} className="group hover:bg-gray-50/50 transition-all">
                      <td className="py-4 px-2">
                        <span className="font-bold text-[#2B3674] text-sm">{teacher.name}</span>
                      </td>
                      <td className="py-4 px-2">
                        <span className="text-gray-500 text-xs font-medium font-mono">{teacher.nip}</span>
                      </td>
                      <td className="py-4 px-2">
                        <span className={`px-3 py-1 rounded-lg text-[10px] font-bold ${
                          (teacher.role || '').includes('Guru') ? 'bg-blue-50 text-blue-600' :
                          (teacher.role || '').includes('Tendik') ? 'bg-purple-50 text-purple-600' :
                          'bg-emerald-50 text-emerald-600'
                        }`}>
                          {teacher.role}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => setPreviewQrTeacher(teacher)}
                          className="inline-flex flex-col items-center p-1.5 bg-white border border-gray-200 rounded-xl hover:border-blue-400 hover:shadow-sm transition-all cursor-pointer"
                          title="Klik untuk perbesar / unduh QR Code"
                        >
                          <QRCodeCanvas
                            value={teacher.qr_code || teacher.nip || String(teacher.id)}
                            size={44}
                            level="M"
                            marginSize={1}
                          />
                          <span className="text-[9px] font-mono font-bold text-gray-400 mt-1">
                            {teacher.qr_code || teacher.nip}
                          </span>
                        </button>
                      </td>
                      <td className="py-4 px-2 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => navigate(`/admin/print-qr?tab=guru&q=${encodeURIComponent(teacher.nip || '')}`)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer" title="Cetak / Unduh Barcode">
                            <Printer className="w-4 h-4" />
                          </button>
                          <button onClick={() => openEditModal(teacher)} className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all" title="Edit Data">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(teacher.id, teacher.name)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            title="Hapus Data"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Modal Tambah Guru */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-white/20">
            <div className="px-8 py-5 bg-[#1e293b] text-white flex justify-between items-center">
              <div>
                <h2 className="font-bold text-lg">Tambah Data Guru</h2>
                <p className="text-[10px] text-gray-300 font-medium">Input data guru secara manual</p>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-white/60 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors">✕</button>
            </div>
            <form onSubmit={handleAddTeacher} className="p-8 space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Nama Lengkap</label>
                <input required type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" value={newTeacher.name} onChange={e => setNewTeacher({...newTeacher, name: e.target.value})} placeholder="Misal: Bpk. Syafiq" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">NIP</label>
                  <input required type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" value={newTeacher.nip} onChange={e => setNewTeacher({...newTeacher, nip: e.target.value})} placeholder="Misal: 198203..." />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Jabatan</label>
                  <select required className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" value={newTeacher.role} onChange={e => setNewTeacher({...newTeacher, role: e.target.value})}>
                    <option value="">Pilih Jabatan</option>
                    <option value="Guru Mapel">Guru Mapel</option>
                    <option value="Wali Kelas">Wali Kelas</option>
                    <option value="Tendik">Tendik</option>
                    <option value="Staff">Staff</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-6 mt-2 border-t border-gray-100">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="flex-1 px-4 py-3 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-200 transition-all">Batal</button>
                <button type="submit" className="flex-1 px-4 py-3 bg-[#1B31BB] text-white rounded-xl text-sm font-bold hover:bg-blue-800 shadow-lg shadow-blue-900/20 transition-all">Simpan Data</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Guru */}
      {isEditModalOpen && editTeacher && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-white/20">
            <div className="px-8 py-5 bg-[#1B31BB] text-white flex justify-between items-center">
              <div>
                <h2 className="font-bold text-lg">Edit Data Guru</h2>
                <p className="text-[10px] text-blue-200 font-medium">Perbarui informasi guru</p>
              </div>
              <button onClick={() => { setIsEditModalOpen(false); setEditTeacher(null); }} className="text-white/60 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors">✕</button>
            </div>
            <form onSubmit={handleUpdateTeacher} className="p-8 space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Nama Lengkap</label>
                <input required type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" value={editTeacher.name} onChange={e => setEditTeacher({...editTeacher, name: e.target.value})} placeholder="Misal: Bpk. Syafiq" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">NIP</label>
                  <input required type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" value={editTeacher.nip} onChange={e => setEditTeacher({...editTeacher, nip: e.target.value})} placeholder="Misal: 198203..." />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-2 uppercase tracking-wide">Jabatan</label>
                  <select required className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all" value={editTeacher.role} onChange={e => setEditTeacher({...editTeacher, role: e.target.value})}>
                    <option value="">Pilih Jabatan</option>
                    <option value="Guru Mapel">Guru Mapel</option>
                    <option value="Wali Kelas">Wali Kelas</option>
                    <option value="Tendik">Tendik</option>
                    <option value="Staff">Staff</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-6 mt-2 border-t border-gray-100">
                <button type="button" onClick={() => { setIsEditModalOpen(false); setEditTeacher(null); }} className="flex-1 px-4 py-3 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-200 transition-all">Batal</button>
                <button type="submit" className="flex-1 px-4 py-3 bg-emerald-500 text-white rounded-xl text-sm font-bold hover:bg-emerald-600 shadow-lg shadow-emerald-500/20 transition-all">Simpan Perubahan</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Preview QR Code Guru */}
      {previewQrTeacher && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          onClick={() => setPreviewQrTeacher(null)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-xs shadow-2xl overflow-hidden p-6 text-center space-y-4 border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                {previewQrTeacher.role}
              </span>
              <button
                type="button"
                onClick={() => setPreviewQrTeacher(null)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#2B3674] leading-tight">
                {previewQrTeacher.name}
              </h3>
              <p className="text-xs font-mono font-bold text-gray-400 mt-1">
                NIP: {previewQrTeacher.nip}
              </p>
            </div>
            <div className="bg-[#F8FAFC] p-5 rounded-2xl border border-gray-100 inline-flex flex-col items-center">
              <QRCodeCanvas
                value={previewQrTeacher.qr_code || previewQrTeacher.nip || String(previewQrTeacher.id)}
                size={190}
                level="H"
                marginSize={2}
              />
              <span className="text-xs font-mono font-bold text-gray-600 mt-2 tracking-widest">
                {previewQrTeacher.qr_code || previewQrTeacher.nip}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleDownloadTeacherQr(previewQrTeacher)}
                className="flex-1 py-2.5 px-3 bg-[#1B31BB] hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Unduh PNG
              </button>
              <button
                type="button"
                onClick={() => {
                  const nip = previewQrTeacher.nip || '';
                  setPreviewQrTeacher(null);
                  navigate(`/admin/print-qr?tab=guru&q=${encodeURIComponent(nip)}`);
                }}
                className="flex-1 py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Cetak Kartu
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default TeachersPage;
