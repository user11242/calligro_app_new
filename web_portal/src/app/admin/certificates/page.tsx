"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Award,
  Users,
  Check,
  Clock,
  Search,
  Filter,
  ShieldCheck,
  Eye,
  Copy,
  Download,
  Loader2,
  BookOpen,
  Sparkles,
  AlertCircle,
  RefreshCw,
  FolderDown,
  UserCheck,
  GraduationCap,
  ChevronDown,
} from "lucide-react";
import { auth, db } from "@/shared/firebase/client";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import Image from "next/image";
import Link from "next/link";
import CertificateModal from "@/features/certificates/ui/CertificateModal";
import CalligroCertificate from "@/features/certificates/ui/CalligroCertificate";
import {
  getAdminCertificatesDataAction,
  issueCertificateAction,
  issueAllPendingCertificatesAction,
} from "@/app/actions/certificates";

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay, ease: "easeOut" as const },
});

const formatDateSafe = (d: any) => {
  if (!d) return "—";
  try {
    if (typeof d.toDate === "function") return d.toDate().toLocaleDateString();
    if (d.seconds) return new Date(d.seconds * 1000).toLocaleDateString();
    if (typeof d === "string") return new Date(d).toLocaleDateString();
  } catch {
    // fallback
  }
  return "—";
};

export default function AdminCertificatesPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [studentsByCourse, setStudentsByCourse] = useState<Record<string, any[]>>({});
  const [userDetailsMap, setUserDetailsMap] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("all");
  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "issued" | "pending">("all");
  const [search, setSearch] = useState("");

  // Action states
  const [issuingKey, setIssuingKey] = useState<string | null>(null);
  const [issuingCourseId, setIssuingCourseId] = useState<string | null>(null);
  const [selectedCertificate, setSelectedCertificate] = useState<any | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Batch download state
  const [batchProgress, setBatchProgress] = useState<{
    active: boolean;
    current: number;
    total: number;
    statusText: string;
  } | null>(null);
  const [activeBatchCert, setActiveBatchCert] = useState<any | null>(null);

  const loadData = useCallback(async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      // 1. Try server action
      try {
        const token = await user.getIdToken();
        const res = await getAdminCertificatesDataAction(token);
        if (res.success && res.courses) {
          setCourses(res.courses || []);
          setTeachers(res.teachers || []);
          setCertificates(res.certificates || []);
          setStudentsByCourse(res.studentsByCourse || {});
          setUserDetailsMap(res.userDetailsMap || {});
          return;
        } else {
          console.warn("Server action returned error:", (res as any)?.error);
        }
      } catch (err) {
        console.warn("Server action failed, using client fallback:", err);
      }

      // 2. Client-side fallback
      const [coursesSnap, certsSnap, teachersSnap] = await Promise.all([
        getDocs(collection(db, "courses")),
        getDocs(collection(db, "certificates")),
        getDocs(query(collection(db, "users"), where("role", "==", "teacher"))),
      ]);

      const courseList: any[] = coursesSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          courseName: data.courseName || data.courseTitle || data.title || "Untitled Course",
          enrolledStudents: Array.isArray(data.enrolledStudents) ? data.enrolledStudents.map(String) : [],
          teacherId: String(data.teacherId || ""),
          totalHours: typeof data.totalHours === "number" ? data.totalHours : (data.durationHours || null),
          ...data,
        };
      });

      const certList: any[] = certsSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          issueDate: data.issueDate?.toDate ? data.issueDate.toDate().toISOString() : data.issueDate || null,
        };
      });

      const teacherMap: Record<string, any> = {};
      const userMap: Record<string, any> = {};
      teachersSnap.docs.forEach((d) => {
        const u = d.data();
        const info = {
          id: d.id,
          name: u.name || u.displayName || u.email?.split("@")[0] || "Teacher",
          email: u.email || "",
          photoUrl: u.photoUrl || u.profilePic || u.avatarUrl || null,
          signatureUrl: u.signatureUrl || null,
          role: u.role || "teacher",
        };
        teacherMap[d.id] = info;
        userMap[d.id] = info;
      });

      // Collect student IDs
      const studentUids = new Set<string>();
      courseList.forEach((c) => {
        (c.enrolledStudents || []).forEach((uid: string) => studentUids.add(uid));
      });
      certList.forEach((cert) => {
        if (cert.studentId) studentUids.add(cert.studentId);
      });

      await Promise.all(
        Array.from(studentUids).map(async (uid) => {
          if (userMap[uid]) return;
          try {
            const uSnap = await getDoc(doc(db, "users", uid));
            if (uSnap.exists()) {
              const u = uSnap.data()!;
              userMap[uid] = {
                id: uid,
                name: u.name || u.displayName || u.email?.split("@")[0] || "Student",
                email: u.email || "",
                photoUrl: u.photoUrl || u.profilePic || u.avatarUrl || null,
              };
            } else {
              userMap[uid] = { id: uid, name: "Student", email: "" };
            }
          } catch {
            userMap[uid] = { id: uid, name: "Student", email: "" };
          }
        })
      );

      const sByCourse: Record<string, any[]> = {};
      courseList.forEach((c) => {
        sByCourse[c.id] = (c.enrolledStudents || []).map((uid: string) => userMap[uid] || { id: uid, name: "Student", email: "" });
      });

      setCourses(courseList);
      setCertificates(certList);
      setTeachers(Object.values(teacherMap));
      setStudentsByCourse(sByCourse);
      setUserDetailsMap(userMap);
    } catch (e) {
      console.error("Failed to load admin certificates data:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        loadData();
      } else {
        setLoading(false);
      }
    });
    return () => unsub();
  }, [loadData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
  };

  // Filter courses based on selected teacher
  const filteredCourses = useMemo(() => {
    if (selectedTeacherId === "all") return courses;
    return courses.filter((c) => c.teacherId === selectedTeacherId);
  }, [courses, selectedTeacherId]);

  // Adjust selected course if it doesn't belong to the selected teacher
  useEffect(() => {
    if (selectedCourseId !== "all") {
      const exists = filteredCourses.some((c) => c.id === selectedCourseId);
      if (!exists) {
        setSelectedCourseId("all");
      }
    }
  }, [selectedTeacherId, filteredCourses, selectedCourseId]);

  // Map of issued certificates by `${courseId}_${studentId}`
  const certMap = useMemo(() => {
    const map = new Map<string, any>();
    certificates.forEach((c) => {
      if (c.courseId && c.studentId) {
        map.set(`${c.courseId}_${c.studentId}`, c);
      }
    });
    return map;
  }, [certificates]);

  // Flattened records of all student enrollments and existing certificates
  const allRecords = useMemo(() => {
    const records: Array<{
      key: string;
      courseId: string;
      courseName: string;
      courseTotalHours?: number | null;
      teacherId: string;
      teacherName: string;
      teacherSignatureUrl?: string | null;
      studentId: string;
      studentName: string;
      studentEmail: string;
      studentPhotoUrl?: string | null;
      isIssued: boolean;
      certificate: any | null;
      issueDate: any | null;
    }> = [];

    const teacherMapById = new Map<string, any>();
    teachers.forEach((t) => teacherMapById.set(t.id, t));

    const courseMapById = new Map<string, any>();
    courses.forEach((c) => courseMapById.set(c.id, c));

    // 1. Process all enrolled students across all courses
    courses.forEach((c) => {
      const t = teacherMapById.get(c.teacherId);
      const teacherName = t?.name || c.teacherName || "Teacher";
      const teacherSignatureUrl = t?.signatureUrl || c.teacherSignatureUrl || null;
      const enrolledList = studentsByCourse[c.id] || [];

      enrolledList.forEach((s) => {
        const cert = certMap.get(`${c.id}_${s.id}`);
        records.push({
          key: `${c.id}_${s.id}`,
          courseId: c.id,
          courseName: c.courseName,
          courseTotalHours: c.totalHours,
          teacherId: c.teacherId,
          teacherName,
          teacherSignatureUrl,
          studentId: s.id,
          studentName: s.name,
          studentEmail: s.email,
          studentPhotoUrl: s.photoUrl,
          isIssued: !!cert,
          certificate: cert || null,
          issueDate: cert?.issueDate || null,
        });
      });
    });

    // 2. Also include any certificates whose student is no longer in enrolledList
    certificates.forEach((cert) => {
      const key = `${cert.courseId}_${cert.studentId}`;
      if (!records.some((r) => r.key === key)) {
        const c = courseMapById.get(cert.courseId);
        const t = teacherMapById.get(cert.teacherId);
        const u = userDetailsMap[cert.studentId];

        records.push({
          key,
          courseId: cert.courseId,
          courseName: cert.courseName || c?.courseName || "Course",
          courseTotalHours: c?.totalHours || cert.totalHours || null,
          teacherId: cert.teacherId || c?.teacherId || "",
          teacherName: cert.teacherName || t?.name || "Teacher",
          teacherSignatureUrl: cert.teacherSignatureUrl || t?.signatureUrl || null,
          studentId: cert.studentId,
          studentName: cert.studentName || u?.name || "Student",
          studentEmail: cert.studentEmail || u?.email || "",
          studentPhotoUrl: u?.photoUrl || null,
          isIssued: true,
          certificate: cert,
          issueDate: cert.issueDate,
        });
      }
    });

    return records;
  }, [courses, teachers, certificates, studentsByCourse, certMap, userDetailsMap]);

  // Filtered records
  const filteredRecords = useMemo(() => {
    return allRecords.filter((record) => {
      // Teacher filter
      if (selectedTeacherId !== "all" && record.teacherId !== selectedTeacherId) {
        return false;
      }
      // Course filter
      if (selectedCourseId !== "all" && record.courseId !== selectedCourseId) {
        return false;
      }
      // Status filter
      if (statusFilter === "issued" && !record.isIssued) return false;
      if (statusFilter === "pending" && record.isIssued) return false;

      // Search query
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = record.studentName.toLowerCase().includes(q);
        const matchesEmail = record.studentEmail.toLowerCase().includes(q);
        const matchesCourse = record.courseName.toLowerCase().includes(q);
        const matchesTeacher = record.teacherName.toLowerCase().includes(q);
        const matchesCertId = record.certificate?.id?.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesCourse && !matchesTeacher && !matchesCertId) {
          return false;
        }
      }

      return true;
    });
  }, [allRecords, selectedTeacherId, selectedCourseId, statusFilter, search]);

  // Overall statistics
  const stats = useMemo(() => {
    const totalIssued = allRecords.filter((r) => r.isIssued).length;
    const totalPending = allRecords.filter((r) => !r.isIssued).length;
    const totalCoursesWithStudents = courses.filter(
      (c) => Array.isArray(c.enrolledStudents) && c.enrolledStudents.length > 0
    ).length;
    const uniqueTeachers = new Set(courses.map((c) => c.teacherId).filter(Boolean)).size;

    return { totalIssued, totalPending, totalCoursesWithStudents, uniqueTeachers };
  }, [allRecords, courses]);

  // Stats for the currently selected filter view
  const currentViewIssuedCount = useMemo(() => {
    return filteredRecords.filter((r) => r.isIssued && r.certificate).length;
  }, [filteredRecords]);

  // Issue single certificate
  const handleIssueSingle = async (courseId: string, studentId: string) => {
    const key = `${courseId}_${studentId}`;
    setIssuingKey(key);
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();
      const res = await issueCertificateAction(token, { courseId, studentId });
      if (res.success && res.certificate) {
        setCertificates((prev) => {
          const filtered = prev.filter((c) => c.id !== res.certificate.id);
          return [res.certificate, ...filtered];
        });
      } else {
        alert((res as any)?.error || "Failed to issue certificate.");
      }
    } catch (err: any) {
      console.error("Error issuing certificate:", err);
      alert(err.message || "Failed to issue certificate.");
    } finally {
      setIssuingKey(null);
    }
  };

  // Issue all pending certificates for a specific course
  const handleIssueAllForCourse = async (courseId: string) => {
    setIssuingCourseId(courseId);
    try {
      const user = auth.currentUser;
      if (!user) return;
      const token = await user.getIdToken();
      const res = await issueAllPendingCertificatesAction(token, courseId);
      if (res.success && res.certificates) {
        setCertificates((prev) => [...res.certificates, ...prev]);
        alert(`Successfully issued ${res.certificates.length} certificate(s)!`);
      } else {
        alert((res as any)?.error || "Failed to issue certificates.");
      }
    } catch (err: any) {
      console.error("Error issuing all certificates:", err);
      alert(err.message || "Failed to issue certificates.");
    } finally {
      setIssuingCourseId(null);
    }
  };

  // Copy Certificate ID
  const handleCopy = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Batch download certificates as a single ZIP archive
  const handleBatchDownloadZip = async (recordsToDownload: typeof filteredRecords) => {
    const issuedOnly = recordsToDownload.filter((r) => r.isIssued && r.certificate);
    if (issuedOnly.length === 0) {
      alert("No issued certificates to download in the current selection.");
      return;
    }

    try {
      const JSZip = (await import("jszip")).default;
      const { toPng } = await import("html-to-image");
      const { jsPDF } = await import("jspdf");

      const zip = new JSZip();
      setBatchProgress({
        active: true,
        current: 0,
        total: issuedOnly.length,
        statusText: "Initializing batch download...",
      });

      for (let i = 0; i < issuedOnly.length; i++) {
        const item = issuedOnly[i];
        setBatchProgress({
          active: true,
          current: i + 1,
          total: issuedOnly.length,
          statusText: `Rendering certificate ${i + 1} of ${issuedOnly.length} (${item.studentName})...`,
        });

        const cert = item.certificate;
        const certDateStr = cert.issueDate
          ? formatDateSafe(cert.issueDate)
          : formatDateSafe(new Date());

        // Update active batch item to render in hidden DOM container
        setActiveBatchCert({
          id: cert.id,
          studentName: item.studentName,
          courseName: item.courseName,
          teacherName: item.teacherName,
          teacherSignatureUrl: item.teacherSignatureUrl,
          dateStr: certDateStr,
          courseDate: cert.issueDate,
          totalHours: item.courseTotalHours,
        });

        // Small delay to ensure DOM and SVG elements are fully rendered
        await new Promise((resolve) => setTimeout(resolve, 200));

        const element = document.getElementById("batch-admin-cert-render");
        if (!element) {
          console.warn("Batch render element missing for", item.studentName);
          continue;
        }

        const imgData = await toPng(element, {
          pixelRatio: 2.5,
          style: {
            transform: "scale(1)",
            transformOrigin: "top left",
          },
          cacheBust: true,
        });

        const pdf = new jsPDF({
          orientation: "landscape",
          unit: "mm",
          format: "a4",
        });
        pdf.addImage(imgData, "PNG", 0, 0, 297, 210);

        const pdfArrayBuffer = pdf.output("arraybuffer");
        const safeStudentName = item.studentName.replace(/[/\\?%*:|"<>]/g, "_").trim();
        const safeCourseName = item.courseName.replace(/[/\\?%*:|"<>]/g, "_").trim();
        const fileName = `${safeCourseName} - ${safeStudentName} (${cert.id.slice(0, 8)}).pdf`;

        zip.file(fileName, pdfArrayBuffer);
      }

      setBatchProgress({
        active: true,
        current: issuedOnly.length,
        total: issuedOnly.length,
        statusText: "Packing ZIP archive...",
      });

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      link.href = url;
      const exportName =
        selectedCourseId !== "all"
          ? `Calligro_Certificates_${filteredCourses.find((c) => c.id === selectedCourseId)?.courseName || "Course"}.zip`
          : selectedTeacherId !== "all"
          ? `Calligro_Certificates_${teachers.find((t) => t.id === selectedTeacherId)?.name || "Teacher"}.zip`
          : `Calligro_All_Certificates_${new Date().toISOString().split("T")[0]}.zip`;

      link.download = exportName.replace(/[/\\?%*:|"<>]/g, "_");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error("Batch download error:", err);
      alert("Failed to complete batch download: " + err.message);
    } finally {
      setActiveBatchCert(null);
      setBatchProgress(null);
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <motion.div {...fadeUp(0)} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-black text-white rounded-xl flex items-center justify-center shadow-lg shadow-black/10">
              <Award className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-gray-900">
                Certificates Hub
              </h1>
              <p className="text-sm text-gray-500 font-medium">
                Issue, audit, and batch download authentic course certificates across all teachers.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-all shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-black" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => handleBatchDownloadZip(filteredRecords)}
            disabled={currentViewIssuedCount === 0 || !!batchProgress?.active}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black text-white text-sm font-bold shadow-lg shadow-black/15 hover:bg-gray-800 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FolderDown className="w-4 h-4 text-amber-400" />
            <span>Download All ({currentViewIssuedCount}) as ZIP</span>
          </button>
        </div>
      </motion.div>

      {/* Metrics Row */}
      <motion.div {...fadeUp(0.05)} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider font-bold text-gray-400">Total Issued</div>
            <div className="text-2xl font-black text-gray-900">{stats.totalIssued}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider font-bold text-gray-400">Pending Issuance</div>
            <div className="text-2xl font-black text-gray-900">{stats.totalPending}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider font-bold text-gray-400">Active Courses</div>
            <div className="text-2xl font-black text-gray-900">{stats.totalCoursesWithStudents}</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider font-bold text-gray-400">Active Teachers</div>
            <div className="text-2xl font-black text-gray-900">{stats.uniqueTeachers}</div>
          </div>
        </div>
      </motion.div>

      {/* Filter and Search Bar */}
      <motion.div {...fadeUp(0.1)} className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Teacher Selector */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Teacher
            </label>
            <div className="relative">
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="w-full pl-3 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-black appearance-none"
              >
                <option value="all">All Teachers ({teachers.length})</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name || t.email}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-3.5 pointer-events-none" />
            </div>
          </div>

          {/* Course Selector */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Course
            </label>
            <div className="relative">
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full pl-3 pr-8 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-black appearance-none"
              >
                <option value="all">All Courses ({filteredCourses.length})</option>
                {filteredCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.courseName}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-3.5 pointer-events-none" />
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Status
            </label>
            <div className="flex bg-gray-100 p-1 rounded-xl">
              <button
                onClick={() => setStatusFilter("all")}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  statusFilter === "all" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setStatusFilter("issued")}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  statusFilter === "issued" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                }`}
              >
                Issued
              </button>
              <button
                onClick={() => setStatusFilter("pending")}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  statusFilter === "pending" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                }`}
              >
                Pending
              </button>
            </div>
          </div>

          {/* Search Query */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Student, Course, ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>
          </div>
        </div>

        {/* Selected Course Quick Actions */}
        {selectedCourseId !== "all" && (
          <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Selected Course:</span>
              <span className="text-sm font-bold text-gray-900">
                {filteredCourses.find((c) => c.id === selectedCourseId)?.courseName}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleIssueAllForCourse(selectedCourseId)}
                disabled={issuingCourseId === selectedCourseId}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition-all border border-emerald-200 disabled:opacity-50"
              >
                {issuingCourseId === selectedCourseId ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>Issue All Pending For Course</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>

      {/* Main Table / List */}
      <motion.div {...fadeUp(0.15)} className="bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-black" />
            <p className="text-sm font-medium text-gray-500">Loading certificates across all courses...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-400">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">No Certificates Found</h3>
            <p className="text-sm text-gray-500 max-w-sm mx-auto">
              No certificate records match your search or filters. Try adjusting the teacher, course, or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/75 text-[11px] font-black uppercase tracking-wider text-gray-400">
                  <th className="py-4 px-6">Student</th>
                  <th className="py-4 px-6">Course</th>
                  <th className="py-4 px-6">Teacher</th>
                  <th className="py-4 px-6">Status & Date</th>
                  <th className="py-4 px-6">Certificate ID</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredRecords.map((record) => {
                  const isIssuing = issuingKey === record.key;
                  const cert = record.certificate;

                  return (
                    <tr key={record.key} className="hover:bg-gray-50/50 transition-colors">
                      {/* Student info */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center font-bold text-gray-600 text-xs shrink-0 overflow-hidden">
                            {record.studentPhotoUrl ? (
                              <img
                                src={record.studentPhotoUrl}
                                alt={record.studentName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              record.studentName[0]?.toUpperCase() || "S"
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900">{record.studentName}</div>
                            {record.studentEmail && (
                              <div className="text-xs text-gray-400 font-mono">{record.studentEmail}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Course info */}
                      <td className="py-4 px-6">
                        <div className="font-semibold text-gray-800 line-clamp-1 max-w-xs">
                          {record.courseName}
                        </div>
                        {record.courseTotalHours && (
                          <div className="text-xs text-gray-400 font-medium">
                            {record.courseTotalHours} Hours
                          </div>
                        )}
                      </td>

                      {/* Teacher info */}
                      <td className="py-4 px-6">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                          <span>{record.teacherName}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        {record.isIssued ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                              <Check className="w-3 h-3 text-emerald-600" />
                              Issued
                            </span>
                            <div className="text-[11px] text-gray-400">
                              {formatDateSafe(record.issueDate)}
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Pending
                          </span>
                        )}
                      </td>

                      {/* Certificate ID */}
                      <td className="py-4 px-6">
                        {cert?.id ? (
                          <button
                            onClick={() => handleCopy(cert.id)}
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-gray-500 hover:text-black transition-colors bg-gray-50 px-2 py-1 rounded border border-gray-200"
                            title="Click to copy ID"
                          >
                            <span>{cert.id.slice(0, 10)}...</span>
                            {copiedId === cert.id ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-gray-400" />
                            )}
                          </button>
                        ) : (
                          <span className="text-gray-300 font-mono text-xs">—</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        {record.isIssued && cert ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() =>
                                setSelectedCertificate({
                                  id: cert.id,
                                  studentId: record.studentId,
                                  studentName: record.studentName,
                                  courseId: record.courseId,
                                  courseName: record.courseName,
                                  teacherName: record.teacherName,
                                  teacherSignatureUrl: record.teacherSignatureUrl,
                                  issueDate: cert.issueDate,
                                  totalHours: record.courseTotalHours,
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 text-xs font-bold transition-all shadow-sm"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View & PDF</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleIssueSingle(record.courseId, record.studentId)}
                            disabled={isIssuing}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black text-white hover:bg-gray-800 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
                          >
                            {isIssuing ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                            )}
                            <span>Issue Now</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Official Certificate Modal for Preview and Download */}
      {selectedCertificate && (
        <CertificateModal
          isOpen={!!selectedCertificate}
          onClose={() => setSelectedCertificate(null)}
          certificate={selectedCertificate}
        />
      )}

      {/* Hidden Offscreen Container for Clean Batch PDF Rendering */}
      <div
        id="batch-admin-cert-container"
        style={{
          position: "fixed",
          left: "-10000px",
          top: "-10000px",
          width: "1123px",
          height: "794px",
          overflow: "hidden",
          pointerEvents: "none",
        }}
      >
        {activeBatchCert && (
          <div id="batch-admin-cert-render">
            <CalligroCertificate
              certificateId={activeBatchCert.id}
              studentName={activeBatchCert.studentName}
              courseName={activeBatchCert.courseName}
              teacherName={activeBatchCert.teacherName}
              teacherSignatureUrl={activeBatchCert.teacherSignatureUrl}
              dateStr={activeBatchCert.dateStr}
              courseDate={activeBatchCert.courseDate}
              totalHours={activeBatchCert.totalHours}
            />
          </div>
        )}
      </div>

      {/* Batch Progress Modal */}
      <AnimatePresence>
        {batchProgress?.active && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-gray-100 text-center space-y-6"
            >
              <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                <FolderDown className="w-8 h-8 animate-bounce" />
              </div>

              <div>
                <h3 className="text-xl font-black text-gray-900 mb-1">Exporting Certificates</h3>
                <p className="text-xs text-gray-500 font-medium">{batchProgress.statusText}</p>
              </div>

              {/* Progress bar */}
              <div className="space-y-2">
                <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-black h-full transition-all duration-300 rounded-full"
                    style={{
                      width: `${(batchProgress.current / Math.max(1, batchProgress.total)) * 100}%`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs font-bold text-gray-400">
                  <span>
                    {batchProgress.current} / {batchProgress.total} completed
                  </span>
                  <span>
                    {Math.round((batchProgress.current / Math.max(1, batchProgress.total)) * 100)}%
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-gray-400">
                Please keep this tab open while high-resolution PDFs are rendered and packaged.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

