import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "./App.css";
import StudentWorkspace from "./StudentWorkspace";

const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const API = `${BASE_URL}/students`;
const AUTH_API = `${BASE_URL}/auth`;
const USERS_API = `${BASE_URL}/users`;


function App() {
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");

  const [student, setStudent] = useState([]);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");


  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);


  // const [page, setPage] = useState(1);
  // const [limit] = useState(5);
  // const [totalPages, setTotalPages] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [courseFilter, setCourseFilter] = useState("")

  //pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  //const [selectedCourse, setSelectedCourse] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editCourse, setEditCourse] = useState("");

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState(null);

  // const [user, setUser] = useState(null);
  // const [authChecking, setAuthChecking] = useState(true);

  // // Admin User Management
  // const [user, setUser] = useState([]);
  // const [usersLoading, setUsersLoading] = useState(false);
  // const [userError, setUserError] = useState("");
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Admin User Management
  const [users, setUsers] = useState([]);
  const [studentAccounts, setStudentAccounts] = useState([]);
  const [selectedStudentAccount, setSelectedStudentAccount] = useState("");
  const [editStudentAccount, setEditStudentAccount] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userError, setUserError] = useState("");

  const [authMode, setAuthMode] = useState("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [activeSection, setActiveSection] = useState(
    window.location.hash || "#dashboard"
  );

  const fetchStudents = useCallback(async ({ showLoading = false } = {}) => {
    if (!user || !["admin", "teacher", "student"].includes(user.role)) {
      return;
    }

    if (showLoading) {
      setLoading(true);
    }

    try {
      const response = await axios.get(API, {
        params: {
          search: searchTerm.trim(),
          course: courseFilter,
        },
        withCredentials: true,
      });

      setError("");
      const data = response.data;

      if (!Array.isArray(data)) {
        throw new Error("Backend response is not a student array.");
      }

      setStudent(data);
      console.log("Search value sent:", searchTerm);
      console.log("API response:", data);
    } catch (err) {
      if (err.response?.status === 401) {
        setUser(null);
        setStudent([]);
        setSearchTerm("");
        setCourseFilter("");
        setCurrentPage(1);
        setAuthPassword("");
        setAuthMode("login");
      }
      console.error(
        "Fetch error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
        err.message ||
        "Backend connection failed. Please check your server."
      );
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [user, searchTerm, courseFilter]);


  // Fetch student login accounts so Admin/Teacher can link records safely.
  const fetchStudentAccounts = useCallback(async () => {
    if (!user || !["admin", "teacher"].includes(user.role)) return;
    try {
      const response = await axios.get(`${USERS_API}/students`, { withCredentials: true });
      setStudentAccounts(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Fetch student accounts error:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Could not load student accounts.");
    }
  }, [user]);

  // Fetch all users (Admin only)
  const fetchUsers = useCallback(async ({ showLoading = false } = {}) => {
    if (user?.role !== "admin") return;

    if (showLoading) {
      setUsersLoading(true);
    }

    try {
      const response = await axios.get(USERS_API, {
        withCredentials: true,
      });

      setUserError("");
      setUsers(response.data);
    } catch (err) {
      console.error("Fetch users error:", err.response?.data || err.message);

      setUserError(
        err.response?.data?.message || "Could not fetch users."
      );
    } finally {
      if (showLoading) {
        setUsersLoading(false);
      }
    }
  }, [user]);


  // Update user role (Admin only)
  const handleRoleChange = async (userId, newRole) => {
    try {
      setUserError("");

      await axios.patch(
        `${USERS_API}/${userId}/role`,
        { role: newRole },
        { withCredentials: true }
      );

      await fetchUsers({ showLoading: true });

    } catch (err) {
      console.error("Role update error:", err.response?.data || err.message);

      setUserError(
        err.response?.data?.message || "Could not update user role."
      );
    }
  };



  // const fetchStudents = async () => {
  //   try {
  //     const response = await axios.get(API, {
  //       params: {
  //         search: searchTerm,
  //         course: selectedCourse,
  //         page: currentPage,
  //         limit: limit
  //       }
  //     });

  //     setStudent(response.data);
  //   } catch (error) {
  //     console.log("Fetch error:", error);
  //   }
  // };


  async function addStudent(e) {
    e.preventDefault();

    if (!name.trim() || !course.trim()) {
      setError("Please enter student name and course.");
      return;
    }

    try {
      setError("");
      setLoading(true);

      const response = await axios.post(
        API,
        {
          name: name.trim(),
          course: course.trim(),
          studentUserId: selectedStudentAccount || null,
        },
        {
          withCredentials: true,
        }
      );

      console.log("Student saved from backend:", response.data);

      setName("");
      setCourse("");
      setSelectedStudentAccount("");
      setCurrentPage(1);




      await fetchStudents();
    } catch (err) {
      console.error(
        "Add student error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
        "Student could not be added. Check the backend POST route."
      );
    } finally {
      setLoading(false);
    }
  }


  // Load student records when the signed-in user or filters change.
  // State updates run in promise callbacks after the request completes.
  useEffect(() => {
    if (!user) return undefined;

    let active = true;
    axios.get(API, {
      params: {
        search: searchTerm.trim(),
        course: courseFilter,
      },
      withCredentials: true,
    })
      .then(({ data }) => {
        if (!active) return;
        if (!Array.isArray(data)) {
          throw new Error("Backend response is not a student array.");
        }
        setError("");
        setStudent(data);
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) {
          setUser(null);
          setStudent([]);
          setSearchTerm("");
          setCourseFilter("");
          setCurrentPage(1);
          setAuthPassword("");
          setAuthMode("login");
        }
        console.error("Fetch error:", err.response?.data || err.message);
        setError(
          err.response?.data?.message ||
          err.message ||
          "Backend connection failed. Please check your server."
        );
      });

    return () => {
      active = false;
    };
  }, [user, searchTerm, courseFilter]);

  // Load Admin user-management data only for Admin accounts.
  useEffect(() => {
    if (user?.role !== "admin") return undefined;

    let active = true;
    axios.get(USERS_API, { withCredentials: true })
      .then(({ data }) => {
        if (!active) return;
        setUserError("");
        setUsers(data);
      })
      .catch((err) => {
        if (!active) return;
        console.error("Fetch users error:", err.response?.data || err.message);
        setUserError(err.response?.data?.message || "Could not fetch users.");
      });

    return () => {
      active = false;
    };
  }, [user?.role]);

  // Load student login accounts for Admin and Teacher record linking.
  useEffect(() => {
    if (!["admin", "teacher"].includes(user?.role)) return undefined;

    let active = true;
    axios.get(`${USERS_API}/students`, { withCredentials: true })
      .then(({ data }) => {
        if (active) {
          setStudentAccounts(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error("Fetch student accounts error:", err.response?.data || err.message);
        setError(err.response?.data?.message || "Could not load student accounts.");
      });

    return () => {
      active = false;
    };
  }, [user?.role]);

  useEffect(() => {
    const checkLogin = async () => {
      try {
        const response = await axios.get(`${AUTH_API}/me`, {
          withCredentials: true,
        });

        setUser(response.data.user);
      } catch {
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    };

    checkLogin();
  }, []);


  // Check authentication when the tab becomes active########################################
  // useEffect(() => {
  //   if (!user) return;

  //   const verifySession = async () => {
  //     try {
  //       await axios.get(`${AUTH_API}/me`, {
  //         withCredentials: true,
  //       });
  //     } catch (error) {
  //       if (error.response?.status === 401) {
  //         setUser(null);
  //         setStudent([]);
  //         setError("");
  //         setAuthMode("login");
  //         setAuthPassword("");
  //       }
  //     }
  //   };

  //   const handleVisibilityChange = () => {
  //     if (document.visibilityState === "visible") {
  //       verifySession();
  //     }
  //   };

  //   document.addEventListener(
  //     "visibilitychange",
  //     handleVisibilityChange
  //   );

  //   return () => {
  //     document.removeEventListener(
  //       "visibilitychange",
  //       handleVisibilityChange
  //     );
  //   };
  // }, [user]);



  const handleAuthSubmit = async (e) => {
    e.preventDefault();

    try {
      setAuthLoading(true);
      setError("");

      if (authMode === "register") {
        await axios.post(
          `${AUTH_API}/register`,
          {
            name: authName.trim(),
            email: authEmail.trim(),
            password: authPassword,
          },
          { withCredentials: true }
        );

        setAuthMode("login");
        setAuthName("");
        setAuthPassword("");


        setError("");
        setSuccessMessage("");
        setSuccessMessage("Registration successful. Please log in.");

        return;
      }

      const response = await axios.post(
        `${AUTH_API}/login`,
        {
          email: authEmail.trim(),
          password: authPassword,
        },
        { withCredentials: true }
      );

      setUser(response.data.user);
      setAuthPassword("");
      setError("");

    } catch (err) {
      console.error(
        "Auth error:",
        err.response?.status,
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
        (authMode === "register"
          ? "Registration failed. Check backend error."
          : "Login failed. Check email and password.")
      );
    }

    finally {
      setAuthLoading(false);
    }
  };

  // const handleLogout = async () => {
  //   try {
  //     await axios.post(
  //       `${AUTH_API}/logout`,
  //       {},
  //       { withCredentials: true }
  //     );
  //   } catch (err) {
  //     console.error("Logout error:", err.response?.data || err.message);
  //   } finally {
  //     setUser(null);
  //     setStudent([]);
  //     setSearchTerm("");
  //     setCourseFilter("");
  //     setError("");
  //     setAuthMode("login");
  //     setAuthEmail("");
  //     setAuthPassword("");
  //   }
  // };



  const handleLogout = async () => {
    // 1. Ask for confirmation
    const confirmed = window.confirm(
      "Are you sure you want to logout?"
    );

    if (!confirmed) return;

    try {
      // 2. Clear the authentication cookie on the backend
      await axios.post(
        `${AUTH_API}/logout`,
        {},
        { withCredentials: true }
      );
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      // 3. Clear frontend session and student data
      setUser(null);
      setStudent([]);
      setUsers([]);
      setStudentAccounts([]);
      setSearchTerm("");
      setCourseFilter("");
      setCurrentPage(1);
      setError("");
      setAuthPassword("");
      setAuthMode("login");

      // 4. Show logout success message
      window.alert("You have been logged out successfully.");
    }
  };



  useEffect(() => {
    if (!user) return;

    const verifySession = async () => {
      try {
        await axios.get(`${AUTH_API}/me`, {
          withCredentials: true,
        });
      } catch (error) {
        if (error.response?.status === 401) {
          setUser(null);
          setStudent([]);
          setSearchTerm("");
          setCourseFilter("");
          setCurrentPage(1);
          setError("");
          setAuthPassword("");
          setAuthMode("login");
        }
      }
    };

    // Check session every 60 seconds
    const intervalId = setInterval(verifySession, 60000);

    // Check again when the browser tab becomes active
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        verifySession();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      clearInterval(intervalId);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [user]);




  function editStudent(selectedStudent) {
    setEditId(selectedStudent._id || selectedStudent.id);
    setEditName(selectedStudent.name);
    setEditCourse(selectedStudent.course);
    setEditStudentAccount(selectedStudent.studentUserId || "");
    setError("");
    setShowModal(true);
  }


  async function saveEdit() {
    if (!editName.trim() || !editCourse.trim()) {
      setError("Name and course cannot be empty.");
      return;
    }

    if (editId === null || editId === undefined) {
      setError("Student ID is missing. Please click Edit again.");
      return;
    }

    try {
      setError("");
      setSaving(true);

      const response = await axios.put(
        `${API}/${editId}`,
        {
          name: editName.trim(),
          course: editCourse.trim(),
          studentUserId: editStudentAccount || null,
        },
        {
          withCredentials: true,
        }
      );

      console.log("Updated student:", response.data);

      await fetchStudents();

      setShowModal(false);
      setEditId(null);
      setEditName("")
      setEditCourse("");
      setEditStudentAccount("");

    } catch (err) {
      console.error("Update error:", err.response?.data || err.message);

      setError(
        err.response?.data?.message ||
        "Student update failed. Check backend and API URL."
      );
    } finally {
      setSaving(false);
    }
  }



  const openDeleteModal = (student) => {
    setStudentToDelete(student);
    setShowDeleteModal(true);
  };

  const deleteStudent = async () => {
    if (!studentToDelete) return;

    try {
      setError("");
      setLoading(true);

      const id = studentToDelete._id || studentToDelete.id;

      await axios.delete(`${API}/${id}`, {
        withCredentials: true,
      });

      setShowDeleteModal(false);
      setStudentToDelete(null);

      await fetchStudents();
    } catch (err) {
      console.error(
        "Delete error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
        err.message ||
        "Student could not be deleted."
      );
    } finally {
      setLoading(false);
    }
  };



  const saveProfile = async (event) => {
    event.preventDefault();
    if (!profileName.trim()) {
      setError("Please enter your name.");
      return;
    }
    try {
      setProfileSaving(true);
      const response = await axios.patch(`${AUTH_API}/profile`, { name: profileName.trim() }, { withCredentials: true });
      setUser(response.data.user);
      setProfileEditing(false);
      setSuccessMessage("Profile name updated successfully.");
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not update profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  const printSelectedRecord = () => {
    if (!selectedRecord) return;
    window.print();
  };

  const filterStudents = student;


  // const filterStudents = student.filter((s) => {
  //   const matchesName = (s.name || "")
  //     .toLowerCase()
  //     .includes(searchTerm.trim().toLowerCase());

  //   const matchesCourse =
  //     courseFilter === "" ||
  //     courseFilter === "All" ||
  //     (s.course || "").toLowerCase() === courseFilter.toLowerCase();

  //   return matchesName && matchesCourse;
  // });

  const totalPages = Math.ceil(filterStudents.length / pageSize);

  const paginatedStudents = filterStudents.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const availableCourses = [
    ...new Set(student.map((s) => s.course).filter(Boolean)),
  ];



  if (authChecking) {
    return <div className="auth-loading">Checking login...</div>;
  }

  if (!user) {
    return (
      <div className="auth-page">
        <form className="auth-card" onSubmit={handleAuthSubmit}>
          <h1>Student Portal</h1>
          <h2>{authMode === "login" ? "Login" : "Create Account"}</h2>

          {authMode === "register" && (
            <div className="input-group">
              <label htmlFor="authName">Full Name</label>
              <input
                id="authName"
                type="text"
                placeholder="Enter your name"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="input-group">
            <label htmlFor="authEmail">Email</label>
            <input
              id="authEmail"
              type="email"
              placeholder="Enter your email"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="authPassword">Password</label>
            <input
              id="authPassword"
              type="password"
              placeholder="Enter your password"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="error-message">{error}</p>}

          {successMessage && (
            <p className="success-message" role="status">
              {successMessage}
            </p>
          )}

          <button type="submit" disabled={authLoading}>
            {authLoading
              ? "Please wait..."
              : authMode === "login"
                ? "Login"
                : "Register"}
          </button>

          <p>
            {authMode === "login"
              ? "Don't have an account?"
              : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "login" ? "register" : "login");
                setError("");
                setSuccessMessage("");
              }}
            // onClick={() => {
            //   setAuthMode(authMode === "login" ? "register" : "login");
            //   setError("");
            // }}
            >
              {authMode === "login" ? "Register" : "Login"}
            </button>
          </p>
        </form>
      </div>
    );
  }



  return (



    <div className="app-layout">

      {/* NEW SIDEBAR */}
      {/* <aside className="sidebar">
        <h2 className="sidebar-title">Student Portal</h2>

        <nav className="sidebar-nav">
          <a href="#dashboard">Dashboard</a>
          <a href="#add-student">Add Student</a>
          <a href="#student-records">Student Records</a>
        </nav>
      </aside> */}


      {/* NEW SIDEBAR */}
      <aside className="sidebar">
        <h2 className="sidebar-title">Student Portal</h2>

        <nav className="sidebar-nav">
          <a
            href="#dashboard"
            className={activeSection === "#dashboard" ? "active" : ""}
            onClick={() => setActiveSection("#dashboard")}
          >
            Dashboard
          </a>

          {user?.role === "student" && (
            <>
              <a href="#my-profile" onClick={() => setActiveSection("#my-profile")} className={activeSection === "#my-profile" ? "active" : ""}>My Profile</a>
              <a href="#student-records" onClick={() => setActiveSection("#student-records")} className={activeSection === "#student-records" ? "active" : ""}>My Records</a>
            </>
          )}

          {user?.role !== "student" && (
            <>
              <a
                href="#add-student"
                className={activeSection === "#add-student" ? "active" : ""}
                onClick={() => setActiveSection("#add-student")}
              >
                Add Student
              </a>


              <a
                href="#student-records"
                className={activeSection === "#student-records" ? "active" : ""}
                onClick={() => setActiveSection("#student-records")}
              >
                Student Records
              </a>
            </>
          )}


          {user?.role === "admin" && (
            <a
              href="#users"
              className={activeSection === "#users" ? "active" : ""}
              onClick={() => setActiveSection("#users")}
            >
              Users
            </a>
          )}
        </nav>
      </aside>


      {/* EXISTING CONTENT START */}
      <main className="main-content">
        <div className="container">

          <header className="page-header" id="dashboard">
            <div>
              <p className="subtitle">STUDENT DATABASE</p>
              <h1>Student Management</h1>
              <p className="description">
                {user?.role === "student"
                  ? "View and track your own student records."
                  : "Add, view, edit and delete student records."}
              </p>
            </div>

            <div className="total-card">
              <span>{user?.role === "student" ? "My Records" : "Total Students"}</span>
              <strong>{student.length}</strong>
            </div>

            <div className="user-actions">
              <span>
                Welcome, {user.name} ({user.role})
              </span>
              <button type="button" onClick={handleLogout}>
                Logout
              </button>
            </div>

          </header>

          {user?.role === "student" && (
            <section className="student-dashboard-grid">
              <article className="student-info-card" id="my-profile">
                <div className="student-card-icon">👤</div>
                <div>
                  <p className="student-card-eyebrow">MY PROFILE</p>
                  <h2>{user.name}</h2>
                  <p>{user.email || "Email not available"}</p>
                  <span className="course-badge">Student Account</span>
                  {!profileEditing ? (
                    <button type="button" className="view-record-btn" onClick={() => { setProfileName(user.name || ""); setProfileEditing(true); }}>Edit Profile Name</button>
                  ) : (
                    <form className="student-profile-edit" onSubmit={saveProfile}>
                      <input aria-label="Profile name" value={profileName} onChange={(e) => setProfileName(e.target.value)} maxLength={80} required />
                      <button type="submit" className="view-record-btn" disabled={profileSaving}>{profileSaving ? "Saving..." : "Save Name"}</button>
                      <button type="button" className="clear-filter-btn" onClick={() => setProfileEditing(false)}>Cancel</button>
                    </form>
                  )}
                </div>
              </article>
              <article className="student-info-card">
                <div className="student-card-icon">🎓</div>
                <div>
                  <p className="student-card-eyebrow">ACADEMIC OVERVIEW</p>
                  <h2>{student.length} Linked Record{student.length === 1 ? "" : "s"}</h2>
                  <p>{[...new Set(student.map((item) => item.course).filter(Boolean))].join(", ") || "No course linked yet"}</p>
                </div>
              </article>
              <article className="student-info-card">
                <div className="student-card-icon">🔎</div>
                <div>
                  <p className="student-card-eyebrow">RECORD TOOLS</p>
                  <h2>Search & Filter</h2>
                  <p>Find your linked records by name or course below.</p>
                </div>
              </article>
            </section>
          )}

          {user?.role !== "student" && (
            <section className="form-card" id="add-student">
              <h2 className="add-student-heading">Add New Student</h2>

              <form onSubmit={addStudent}>
                <div className="input-group">
                  <label htmlFor="studentName">Student Name</label>
                  <input
                    id="studentName"
                    type="text"
                    placeholder="Enter student name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>



                <div className="input-group">
                  <label htmlFor="studentCourse">Course</label>
                  <input
                    id="studentCourse"
                    type="text"
                    placeholder="Enter course"
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                  />
                </div>


                <div className="input-group">
                  <label htmlFor="studentAccountLink">Link to Student Login (optional)</label>
                  <select id="studentAccountLink" value={selectedStudentAccount} onChange={(e) => setSelectedStudentAccount(e.target.value)}>
                    <option value="">Not linked</option>
                    {studentAccounts.map((account) => <option key={account._id} value={account._id}>{account.name} ({account.email})</option>)}
                  </select>
                </div>

                <button className="student-add-btn" type="submit" disabled={loading}>
                  {loading ? "Please wait..." : "+ Add Student"}
                </button>
              </form>
            </section>
          )}

          <StudentWorkspace user={user} onStudentAccountCreated={fetchStudentAccounts} />

          {error && (
            <div className="error-message" role="alert">
              {error}
              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
              > x </button>
            </div>
          )}

          {successMessage && user?.role === "student" && (
            <p className="success-message" role="status">{successMessage}</p>
          )}

          <section className="table-card" id="student-records">
              <div className="table-heading">
                <div>
                  <h2>{user?.role === "student" ? "My Student Records" : "Student Record"}</h2>
                  <p>{user?.role === "student"
                    ? "View the student records linked to your account. These details are read-only."
                    : "Manage your student details here."}</p>
                </div>

                <button
                  className="refresh-btn"
                  type="button"
                  onClick={() => fetchStudents({ showLoading: true })}
                  disabled={loading}
                >{loading ? "Refreshing..." : "Refresh"}</button>
              </div>



              {user?.role !== "student" && <div className="filter-controls">
                {/* Search by student name */}
                <input
                  type="text"
                  placeholder="Search student by name"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                />




                <select
                  value={courseFilter}
                  onChange={(e) => {
                    setCourseFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="">All Courses</option>
                  <option value="React">React</option>
                  <option value="Java">Java</option>
                  <option value="Python">Python</option>

                  {availableCourses
                    .filter(
                      (availableCourse) =>
                        !["react", "java", "python"].includes(
                          availableCourse.toLowerCase()
                        )
                    )

                    .map((availableCourse) => (
                      <option key={availableCourse} value={availableCourse}>
                        {availableCourse}
                      </option>
                    ))
                    /* {[...new Set(student.map((s) => s.course))]
                    .filter((course) => course)
                    .map((course) => (
                      <option key={course} value={course}>
                        {course}
                      </option>
                    ))} */
                  }
                </select>


                <button
                  type="button"
                  className="clear-filter-btn"
                  onClick={() => {
                    setSearchTerm("");
                    setCourseFilter("");
                    setCurrentPage(1);
                  }}
                >
                  Clear Filters
                </button>
              </div>}

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>S.No.</th>
                      <th>Student</th>
                      <th>Course</th>
                      {/* <th>Action</th> */}
                      {user?.role === "student" ? <th>Details</th> : <th>Action</th>}
                    </tr>
                  </thead>

                  <tbody>
                    {loading ? (
                      <tr>
                        {/* <td colSpan="4" className="empty-message"> */}
                        <td colSpan={user?.role === "student" ? 4 : 4}>
                          Loading students...
                        </td>
                      </tr>
                    ) : filterStudents.length === 0 ? (
                      <tr>
                        {/* <td colSpan="4" className="empty-message"> */}
                        <td colSpan={user?.role === "student" ? 4 : 4}>
                          {user?.role === "student"
                            ? "No student records are linked to your account yet. Please contact your teacher or administrator."
                            : "No students found. Add your first student!"}
                        </td>
                      </tr>
                    ) : (

                      paginatedStudents.map((studentItem, index) => (
                        <tr key={studentItem._id || studentItem.id}>
                          <td>{(currentPage - 1) * pageSize + index + 1}</td>

                          <td className="student-name">
                            {studentItem.name}
                          </td>

                          <td>
                            <span className="course-badge">
                              {studentItem.course}
                            </span>
                          </td>

                          {user?.role === "student" && (
                            <td>
                              <button className="view-record-btn" type="button" onClick={() => setSelectedRecord(studentItem)}>View Details</button>
                            </td>
                          )}

                          {user?.role !== "student" && (
                            <td>
                              <div className="actions">
                                <button
                                  className="edit-btn"
                                  type="button"
                                  onClick={() => editStudent(studentItem)}
                                >
                                  Edit
                                </button>

                                <button
                                  className="delete-btn"
                                  type="button"
                                  onClick={() => openDeleteModal(studentItem)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))




                          /* <div className="actions">
                            <button
                              className="edit-btn"
                              type="button"
                              onClick={() => editStudent(studentItem)}
                            >
                              Edit
                            </button>

                            <button
                              className="delete-btn"
                              type="button"
                              onClick={() => openDeleteModal(studentItem)}
                            >
                              Delete
                            </button>
                          </div> */
                  
                    )}
              </tbody>
            </table>



              {/* <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Student</th>
                    <th>Course</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan="4" className="empty-message">
                        Loading students...
                      </td>
                    </tr>
                  ) : filterStudents.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty-message">
                        No students found. Add your first student!

                      </td>
                    </tr>
                  ) : (

                     paginatedStudents.map((studentItem, index) => (//###########################3
                  <tr key={studentItem._id || studentItem.id}>
                    <td>
                      <td>{studentItem.studentId ?? "—"}</td>
                    </td>
                    <td className="student-name">{studentItem.name}</td>

                    <td>{(currentPage - 1) * pageSize + index + 1}</td>


                    <td>
                      <span className="course-badge">
                        {studentItem.course}
                      </span>
                    </td>
                    <td>
                      <div className="actions">
                        <button
                          className="edit-btn"
                          type="button"
                          onClick={() => editStudent(studentItem)}
                        >Edit</button>

                        <button
                          className="delete-btn"
                          type="button"
                          onClick={() => openDeleteModal(studentItem)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                   ))
                   )}
               </tbody>
               </table> */}


          <div className="pagination">
            <button
              type="button"
              onClick={() => setCurrentPage((previousPage) =>
                Math.max(1, previousPage - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </button>

            <span>
              Page {currentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setCurrentPage((previousPage) =>
                  Math.min(totalPages, previousPage + 1)
                )
              }
              disabled={currentPage >= totalPages || totalPages === 0}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {showModal && (
        <div className="model-overlay">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-title"
          >
            <h2 id="edit-title">Edit Student</h2>

            <div className="input-group">
              <label htmlFor="editStudentName">Student Name</label>

              <input
                id="editStudentName"
                type="text"
                placeholder="Enter student name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>


            <div className="input-group">
              <label htmlFor="editStudentCourse">Course</label>
              <input
                id="editStudentCourse"
                type="text"
                placeholder="Enter course"
                value={editCourse}
                onChange={(e) => setEditCourse(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label htmlFor="editStudentAccount">Link to Student Login</label>
              <select id="editStudentAccount" value={editStudentAccount} onChange={(e) => setEditStudentAccount(e.target.value)}>
                <option value="">Not linked</option>
                {studentAccounts.map((account) => <option key={account._id} value={account._id}>{account.name} ({account.email})</option>)}
              </select>
            </div>

            <div className="model-actions">
              <button
                className="add-btn"
                type="button"
                onClick={saveEdit}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                className="cancle-btn"
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setEditId(null);
                  setEditName("");
                  setEditCourse("");
                  setEditStudentAccount("");
                  setError("");
                }}
              >
                Cancel
              </button>
            </div>


          </div>
        </div>
      )}


      {selectedRecord && user?.role === "student" && (
        <>
          <div className="modal-overlay">
            <div className="modal student-record-modal" role="dialog" aria-modal="true" aria-labelledby="student-detail-title">
              <h2 id="student-detail-title">My Academic Record</h2>
              <div className="student-detail-list">
                <p><span>Student Name</span><strong>{selectedRecord.name}</strong></p>
                <p><span>Course</span><strong>{selectedRecord.course}</strong></p>
                <p><span>Record Created</span><strong>{selectedRecord.createdAt ? new Date(selectedRecord.createdAt).toLocaleDateString() : "Not available"}</strong></p>
                <p><span>Record Updated</span><strong>{selectedRecord.updatedAt ? new Date(selectedRecord.updatedAt).toLocaleDateString() : "Not available"}</strong></p>
              </div>
              <p className="student-detail-note">Only information currently stored in your student record is shown here.</p>
              <div className="model-actions">
                <button className="add-btn" type="button" onClick={printSelectedRecord}>Print / Save as PDF</button>
                <button className="cancle-btn" type="button" onClick={() => setSelectedRecord(null)}>Close</button>
              </div>
            </div>
          </div>
          <div className="student-print-card">
            <h1>Student Management System</h1>
            <h2>Student Record</h2>
            <p><strong>Student Name:</strong> {selectedRecord.name}</p>
            <p><strong>Email:</strong> {user.email || "Not available"}</p>
            <p><strong>Course:</strong> {selectedRecord.course}</p>
            <p><strong>Record Created:</strong> {selectedRecord.createdAt ? new Date(selectedRecord.createdAt).toLocaleDateString() : "Not available"}</p>
            <p><strong>Record Updated:</strong> {selectedRecord.updatedAt ? new Date(selectedRecord.updatedAt).toLocaleDateString() : "Not available"}</p>
            <p className="print-footnote">Generated from the Student Management System.</p>
          </div>
        </>
      )}

      {showDeleteModal && (
        <div className="modal-overlay">
          <div className="delete-modal">
            <h2>Confirm Delete</h2>

            <p>
              Are you sure you want to delete{" "}
              <strong>{studentToDelete?.name}</strong>?
            </p>

            <div className="modal-buttons">
              <button
                type="button"
                className="cancel-btn"
                onClick={() => {
                  setShowDeleteModal(false);
                  setStudentToDelete(null);
                }}
              >
                No, Cancel
              </button>

              <button
                type="button"
                className="confirm-delete-btn"
                onClick={deleteStudent}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}



      {/* ADMIN USER MANAGEMENT */}
      {user?.role === "admin" && activeSection === "#users" && (
        <section className="table-card" id="users">

          <div className="table-heading">
            <div>
              <h2>User Management</h2>
              <p>View registered users and manage their roles.</p>
            </div>

            <button
              className="refresh-btn"
              type="button"
              onClick={() => fetchUsers({ showLoading: true })}
              disabled={usersLoading}
            >
              {usersLoading ? "Loading..." : "Refresh Users"}
            </button>
          </div>

          {userError && (
            <div className="error-message" role="alert">
              {userError}
              <button
                type="button"
                onClick={() => setUserError("")}
              >
                x
              </button>
            </div>
          )}

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>S.No.</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Current Role</th>
                  <th>Change Role</th>
                </tr>
              </thead>

              <tbody>
                {usersLoading ? (
                  <tr>
                    <td colSpan="5" className="empty-message">
                      Loading users...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty-message">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((userItem, index) => (
                    <tr key={userItem._id}>
                      <td>{index + 1}</td>

                      <td>{userItem.name}</td>

                      <td>{userItem.email}</td>

                      <td>
                        <span className="course-badge">
                          {userItem.role}
                        </span>
                      </td>

                      <td>
                        <select
                          value={userItem.role}
                          onChange={(e) =>
                            handleRoleChange(
                              userItem._id,
                              e.target.value
                            )
                          }
                          //disabled={userItem._id === user.id}
                          disabled={userItem._id === (user._id || user.id)}
                        >
                          <option value="admin">Admin</option>
                          <option value="teacher">Teacher</option>
                          <option value="student">Student</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </section>
      )}



      {/* Footer - newly added */}
      <footer className="app-footer">
        <p>© 2026 Student Management System</p>
        <p>Designed to manage student records efficiently.</p>

      </footer>

    </div>

      </main >
    </div >
  );
}

export default App;




