import { useEffect, useMemo, useRef, useState } from "react";
import { toast, Toaster } from "sonner";
import axios from "../../api/axios";
import { useNavigate } from "react-router-dom";

import AdminSidebar from "../../components/admin/AdminSidebar";
import AdminHeader from "../../components/admin/AdminHeader";
import AdminStatsCards from "../../components/admin/AdminStatsCards";
import AdminRoleSummary from "../../components/admin/AdminRoleSummary";
import DashboardCharts from "../../components/admin/DashboardCharts";
import PendingThesisTable from "../../components/admin/PendingThesisTable";
import UsersSection from "../../components/admin/UsersSection";
import ThesisSection from "../../components/admin/ThesisSection";
import EditRoleModal from "../../components/admin/EditRoleModal";
import SubmissionDeadlineCard from "../../components/admin/SubmissionDeadlineCard";

import { exportUsersCSV } from "../../utils/admin/exportUsersCSV";
import { exportUsersPDF } from "../../utils/admin/exportUsersPDF";
import { exportThesisCSV } from "../../utils/admin/exportThesisCSV";
import { exportThesisPDF } from "../../utils/admin/exportThesisPDF";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [thesis, setThesis] = useState([]);
  const [pending, setPending] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");

  const [search, setSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [thesisStatusFilter, setThesisStatusFilter] = useState("all");

  const [editUser, setEditUser] = useState(null);
  const [newRole, setNewRole] = useState("");
  const [showModal, setShowModal] = useState(false);

  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  const currentUser = JSON.parse(localStorage.getItem("user")) || {};

  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersRes, statsRes, thesisRes, pendingRes, chartRes] =
        await Promise.all([
          axios.get("/admin/users"),
          axios.get("/admin/stats"),
          axios.get("/admin/thesis"),
          axios.get("/admin/pending-thesis"),
          axios.get("/admin/chart"),
        ]);

      setUsers(usersRes.data || []);
      setStats(statsRes.data || {});
      setThesis(thesisRes.data || []);
      setPending(pendingRes.data || []);
      setChartData(chartRes.data || []);
    } catch (err) {
      console.log(err);
      toast.error("API error! Check backend");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openEditModal = (user) => {
    setEditUser(user);
    setNewRole(user.role);
    setShowModal(true);
  };

  const closeModal = () => {
    setEditUser(null);
    setNewRole("");
    setShowModal(false);
  };

  const saveRole = async () => {
    if (!newRole) return toast.error("Role is required");

    try {
      const res = await axios.patch(`/admin/users/${editUser._id}`, {
        role: newRole,
      });

      toast.success("Role updated successfully");
      setUsers((prev) =>
        prev.map((u) => (u._id === editUser._id ? res.data : u)),
      );
      closeModal();
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed!");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await axios.delete(`/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
      toast.success("User deleted");
    } catch {
      toast.error("Delete failed!");
    }
  };

  const handleDeleteThesis = async (id) => {
    if (!window.confirm("Are you sure you want to delete this thesis?")) return;
    try {
      await axios.delete(`/admin/thesis/${id}`);
      setThesis((prev) => prev.filter((t) => t._id !== id));
      setPending((prev) => prev.filter((t) => t._id !== id));
      toast.success("Thesis deleted successfully");
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed");
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post("/auth/logout");
      localStorage.removeItem("user");
      window.location.href = "/login";
    } catch {
      toast.error("Logout failed");
    }
  };

  const handleAccountStatus = async (id, status) => {
    const actionText =
      status === "active"
        ? "activate"
        : status === "disabled"
          ? "disable"
          : "move to pending";

    if (
      !window.confirm(`Are you sure you want to ${actionText} this account?`)
    ) {
      return;
    }

    try {
      const res = await axios.patch(`/admin/users/${id}/status`, {
        status,
      });

      toast.success(res.data.message || "Account status updated");

      setUsers((prev) => prev.map((u) => (u._id === id ? res.data.user : u)));
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to update account");
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchSearch =
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.idNo?.toLowerCase().includes(searchText) ||
        u.role?.toLowerCase().includes(search.toLowerCase()) ||
        u.status?.toLowerCase().includes(searchText);

      const matchRole =
        userRoleFilter === "all" ? true : u.role === userRoleFilter;

      return matchSearch && matchRole;
    });
  }, [users, search, userRoleFilter]);

  const filteredThesis = useMemo(() => {
    return thesis.filter((t) =>
      thesisStatusFilter === "all" ? true : t.status === thesisStatusFilter,
    );
  }, [thesis, thesisStatusFilter]);

  const roleSummary = useMemo(
    () => ({
      admins: users.filter((u) => u.role === "admin").length,
      supervisors: users.filter((u) => u.role === "supervisor").length,
      evaluators: users.filter((u) => u.role === "evaluator").length,
      thirdEvaluators: users.filter((u) => u.role === "third_evaluator").length,
    }),
    [users],
  );

  const declinedCount = useMemo(
    () => thesis.filter((t) => t.status === "declined").length,
    [thesis],
  );

  const pieData = [
    { name: "Completed", value: stats.completed || 0 },
    { name: "Pending", value: stats.pending || 0 },
    { name: "Declined", value: declinedCount || 0 },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <Toaster position="top-right" />

      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        handleLogout={handleLogout}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <AdminHeader
          activeTab={activeTab}
          fetchData={fetchData}
          currentUser={currentUser}
          handleLogout={handleLogout}
          dropdownRef={dropdownRef}
          showProfileDropdown={showProfileDropdown}
          setShowProfileDropdown={setShowProfileDropdown}
        />

        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <AdminStatsCards
              stats={stats}
              thesisCount={thesis.length}
              declinedCount={declinedCount}
            />
            <AdminRoleSummary roleSummary={roleSummary} />
            <SubmissionDeadlineCard />
            <DashboardCharts chartData={chartData} pieData={pieData} />
            <PendingThesisTable pending={pending} />
          </div>
        )}

        {activeTab === "users" && (
          <UsersSection
            search={search}
            setSearch={setSearch}
            userRoleFilter={userRoleFilter}
            setUserRoleFilter={setUserRoleFilter}
            filteredUsers={filteredUsers}
            openEditModal={openEditModal}
            handleDelete={handleDelete}
            handleAccountStatus={handleAccountStatus}
            onExportCSV={() => exportUsersCSV(filteredUsers)}
            onExportPDF={() => exportUsersPDF(filteredUsers)}
          />
        )}

        {activeTab === "thesis" && (
          <ThesisSection
            thesisStatusFilter={thesisStatusFilter}
            setThesisStatusFilter={setThesisStatusFilter}
            filteredThesis={filteredThesis}
            handleDeleteThesis={handleDeleteThesis}
            onViewDetails={(id) => navigate(`/admin/thesis/${id}`)}
            onExportCSV={() => exportThesisCSV(filteredThesis)}
            onExportPDF={() => exportThesisPDF(filteredThesis)}
          />
        )}
      </main>

      <EditRoleModal
        showModal={showModal}
        editUser={editUser}
        newRole={newRole}
        setNewRole={setNewRole}
        closeModal={closeModal}
        saveRole={saveRole}
      />
    </div>
  );
}
