import React, { useState, useEffect } from "react";
import {
  Trash2,
  Edit,
  MessageCircle,
  Heart,
  Smile,
  ThumbsUp,
  Send,
  Plus,
  LogOut,
  RefreshCw,
  Database,
  Loader2,
  TrendingUp,
  Users,
  FileText,
  Search,
  Bell,
  Settings,
  BookmarkPlus,
  Share2,
  MoreHorizontal,
} from "lucide-react";
const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:3001"}/api`;
console.log(API_URL);

//const API_URL = "http://localhost:3001/api";

const App = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [view, setView] = useState("login");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Auth form states
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [regFullName, setRegFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");

  // Post form states
  const [editingPostId, setEditingPostId] = useState(null);
  const [postTitle, setPostTitle] = useState("");
  const [postDescription, setPostDescription] = useState("");
  const [commentTexts, setCommentTexts] = useState({});

  useEffect(() => {
    if (token) {
      fetchCurrentUser();
      fetchPosts();
    }
  }, [token]);

  const apiCall = async (endpoint, options = {}) => {
    try {
      const headers = {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      };

      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const user = await apiCall("/auth/me");
      setCurrentUser(user);
    } catch (err) {
      localStorage.removeItem("token");
      setToken(null);
      setView("login");
    }
  };

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const data = await apiCall("/posts");
      setPosts(data);
    } catch (err) {
      console.error("Failed to fetch posts");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await apiCall("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      localStorage.setItem("token", data.token);
      setToken(data.token);
      setCurrentUser(data.user);
      setView("feed");
      setLoginEmail("");
      setLoginPassword("");
    } catch (err) {
      // Error already set in apiCall
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await apiCall("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          fullName: regFullName,
          email: regEmail,
          password: regPassword,
        }),
      });
      localStorage.setItem("token", data.token);
      setToken(data.token);
      setCurrentUser(data.user);
      setView("feed");
      setRegFullName("");
      setRegEmail("");
      setRegPassword("");
    } catch (err) {
      // Error already set in apiCall
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setCurrentUser(null);
    setView("login");
    setPosts([]);
  };

  const handleCreateOrUpdatePost = async () => {
    setError("");
    setLoading(true);
    try {
      if (editingPostId) {
        const updated = await apiCall(`/posts/${editingPostId}`, {
          method: "PUT",
          body: JSON.stringify({
            title: postTitle,
            description: postDescription,
          }),
        });
        setPosts(posts.map((p) => (p.id === editingPostId ? updated : p)));
      } else {
        const newPost = await apiCall("/posts", {
          method: "POST",
          body: JSON.stringify({
            title: postTitle,
            description: postDescription,
          }),
        });
        setPosts([newPost, ...posts]);
      }
      setPostTitle("");
      setPostDescription("");
      setEditingPostId(null);
      setView("feed");
    } catch (err) {
      // Error already set in apiCall
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!confirm("Are you sure you want to delete this post?")) return;
    setLoading(true);
    try {
      await apiCall(`/posts/${postId}`, { method: "DELETE" });
      setPosts(posts.filter((p) => p.id !== postId));
    } catch (err) {
      // Error already set in apiCall
    } finally {
      setLoading(false);
    }
  };

  const handleEditPost = (post) => {
    setEditingPostId(post.id);
    setPostTitle(post.title);
    setPostDescription(post.description);
    setView("createPost");
  };

  const handleAddComment = async (postId) => {
    const text = commentTexts[postId]?.trim();
    if (!text) return;
    setLoading(true);
    try {
      const comment = await apiCall(`/posts/${postId}/comments`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      setPosts(
        posts.map((p) =>
          p.id === postId ? { ...p, comments: [...p.comments, comment] } : p
        )
      );
      setCommentTexts({ ...commentTexts, [postId]: "" });
    } catch (err) {
      // Error already set in apiCall
    } finally {
      setLoading(false);
    }
  };

  const handleReaction = async (postId, emoji) => {
    try {
      const result = await apiCall(`/posts/${postId}/reactions`, {
        method: "POST",
        body: JSON.stringify({ emoji }),
      });

      setPosts(
        posts.map((p) => {
          if (p.id === postId) {
            if (result.removed) {
              return {
                ...p,
                reactions: p.reactions.filter(
                  (r) => !(r.userId === currentUser.id && r.emoji === emoji)
                ),
              };
            } else {
              return { ...p, reactions: [...p.reactions, result] };
            }
          }
          return p;
        })
      );
    } catch (err) {
      // Error already set in apiCall
    }
  };

  const handleSeed = async () => {
    setLoading(true);
    try {
      await apiCall("/seed", { method: "POST" });
      await fetchPosts();
      alert("Demo data seeded successfully!");
    } catch (err) {
      // Error already set in apiCall
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    if (!confirm("This will delete all data. Are you sure?")) return;
    setLoading(true);
    try {
      await apiCall("/clear", { method: "POST" });
      setPosts([]);
      alert("All data cleared!");
    } catch (err) {
      // Error already set in apiCall
    } finally {
      setLoading(false);
    }
  };

  const getReactionCount = (post, emoji) => {
    return post.reactions?.filter((r) => r.emoji === emoji).length || 0;
  };

  const hasUserReacted = (post, emoji) => {
    return post.reactions?.some(
      (r) => r.userId === currentUser?.id && r.emoji === emoji
    );
  };

  if (!token || !currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-grid-slate-200 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] bg-top"></div>

        <div className="relative bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-10 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl mb-4 shadow-lg">
              <FileText className="text-white" size={32} />
            </div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 text-transparent bg-clip-text">
              MiniBlog
            </h1>
            <p className="text-slate-600 font-medium">
              Professional blogging platform
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-lg mb-6">
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {view === "login" ? (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition shadow-sm"
                  placeholder="you@company.com"
                  onKeyPress={(e) => e.key === "Enter" && handleLogin()}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition shadow-sm"
                  placeholder="Enter your password"
                  onKeyPress={(e) => e.key === "Enter" && handleLogin()}
                />
              </div>
              <button
                onClick={handleLogin}
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3.5 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  "Sign In"
                )}
              </button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-slate-500">
                    New to MiniBlog?
                  </span>
                </div>
              </div>

              <button
                onClick={() => setView("register")}
                className="w-full border-2 border-slate-200 text-slate-700 py-3.5 rounded-xl font-semibold hover:bg-slate-50 transition-all"
              >
                Create Account
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition shadow-sm"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition shadow-sm"
                  placeholder="you@company.com"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition shadow-sm"
                  placeholder="Create a password"
                  onKeyPress={(e) => e.key === "Enter" && handleRegister()}
                />
              </div>
              <button
                onClick={handleRegister}
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3.5 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  "Create Account"
                )}
              </button>
              <button
                onClick={() => setView("login")}
                className="w-full text-blue-600 hover:text-blue-700 font-semibold transition py-2"
              >
                ← Back to Sign In
              </button>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-200">
            <p className="text-xs text-slate-500 text-center">
              Demo environment • Data stored in-memory
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Professional Header */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FileText className="text-white" size={20} />
                </div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-blue-900 text-transparent bg-clip-text">
                  MiniBlog
                </h1>
              </div>

              <nav className="hidden md:flex items-center gap-1">
                <button
                  onClick={() => setView("feed")}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    view === "feed"
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  Feed
                </button>
                <button className="px-4 py-2 rounded-lg font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all">
                  Trending
                </button>
              </nav>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-xl">
                <Search size={18} className="text-slate-400" />
                <input
                  type="text"
                  placeholder="Search posts..."
                  className="bg-transparent border-none outline-none text-sm w-48 text-slate-700 placeholder-slate-400"
                />
              </div>

              <button className="p-2.5 text-slate-600 hover:bg-slate-100 rounded-xl transition-all relative">
                <Bell size={20} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-semibold text-slate-900">
                    {currentUser.fullName}
                  </p>
                  <p className="text-xs text-slate-500">{currentUser.email}</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-semibold shadow-md">
                  {currentUser.fullName.charAt(0).toUpperCase()}
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2.5 text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                  title="Logout"
                >
                  <LogOut size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-6 py-4 rounded-xl mb-6 shadow-sm">
            <p className="font-medium">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-8">
            {view === "feed" ? (
              <>
                {/* Action Bar */}
                <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
                  <div className="flex items-center gap-4 mb-4">
                    <button
                      onClick={() => setView("createPost")}
                      className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                      <Plus size={20} />
                      Create New Post
                    </button>
                    <button
                      onClick={fetchPosts}
                      disabled={loading}
                      className="px-4 py-3.5 bg-slate-100 text-slate-700 rounded-xl font-medium hover:bg-slate-200 transition-all disabled:opacity-50"
                      title="Refresh feed"
                    >
                      <RefreshCw
                        size={20}
                        className={loading ? "animate-spin" : ""}
                      />
                    </button>
                  </div>

                  <div className="flex gap-2 pt-4 border-t border-slate-200">
                    <button
                      onClick={handleSeed}
                      disabled={loading}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium hover:bg-emerald-100 transition-all disabled:opacity-50"
                    >
                      <Database size={16} />
                      Seed Data
                    </button>
                    <button
                      onClick={handleClear}
                      disabled={loading}
                      className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100 transition-all disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                      Clear All
                    </button>
                  </div>
                </div>

                {/* Posts Feed */}
                {loading && posts.length === 0 ? (
                  <div className="text-center py-20">
                    <Loader2
                      className="animate-spin mx-auto text-blue-600 mb-4"
                      size={48}
                    />
                    <p className="text-slate-500 font-medium">
                      Loading posts...
                    </p>
                  </div>
                ) : posts.length === 0 ? (
                  <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200 p-16 text-center">
                    <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <MessageCircle size={40} className="text-slate-400" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">
                      No posts yet
                    </h3>
                    <p className="text-slate-500 mb-6">
                      Be the first to share something with the community!
                    </p>
                    <button
                      onClick={() => setView("createPost")}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg"
                    >
                      <Plus size={20} />
                      Create First Post
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {posts.map((post) => (
                      <article
                        key={post.id}
                        className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-lg transition-all"
                      >
                        <div className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-start gap-3 flex-1">
                              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-semibold shadow-md flex-shrink-0">
                                {post.author?.fullName
                                  ?.charAt(0)
                                  .toUpperCase() || "U"}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h2 className="text-xl font-bold text-slate-900 mb-1 leading-tight">
                                  {post.title}
                                </h2>
                                <div className="flex items-center gap-2 text-sm text-slate-500">
                                  <span className="font-medium">
                                    {post.author?.fullName || "Unknown"}
                                  </span>
                                  <span>•</span>
                                  <span>
                                    {new Date(
                                      post.createdAt
                                    ).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    })}
                                  </span>
                                </div>
                              </div>
                            </div>
                            {post.authorId === currentUser.id && (
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handleEditPost(post)}
                                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                  title="Edit post"
                                >
                                  <Edit size={18} />
                                </button>
                                <button
                                  onClick={() => handleDeletePost(post.id)}
                                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                  title="Delete post"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            )}
                          </div>

                          <p className="text-slate-700 leading-relaxed mb-6 whitespace-pre-wrap">
                            {post.description}
                          </p>

                          {/* Reactions */}
                          <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-100">
                            {["❤️", "👍", "😊"].map((emoji) => (
                              <button
                                key={emoji}
                                onClick={() => handleReaction(post.id, emoji)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                                  hasUserReacted(post, emoji)
                                    ? "bg-blue-100 text-blue-700 shadow-sm"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                              >
                                <span className="text-base">{emoji}</span>
                                <span>{getReactionCount(post, emoji)}</span>
                              </button>
                            ))}

                            <div className="flex-1"></div>

                            <button
                              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                              title="Bookmark"
                            >
                              <BookmarkPlus size={18} />
                            </button>
                            <button
                              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                              title="Share"
                            >
                              <Share2 size={18} />
                            </button>
                          </div>

                          {/* Comments */}
                          <div>
                            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                              <MessageCircle
                                size={18}
                                className="text-blue-600"
                              />
                              <span>{post.comments?.length || 0} Comments</span>
                            </h3>

                            {post.comments?.map((comment) => (
                              <div
                                key={comment.id}
                                className="mb-4 pl-4 border-l-2 border-blue-200 hover:border-blue-400 transition-colors"
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="w-6 h-6 bg-gradient-to-br from-slate-400 to-slate-600 rounded-lg flex items-center justify-center text-white text-xs font-semibold">
                                    {comment.author?.fullName
                                      ?.charAt(0)
                                      .toUpperCase()}
                                  </div>
                                  <p className="text-sm font-semibold text-slate-900">
                                    {comment.author?.fullName}
                                  </p>
                                </div>
                                <p className="text-slate-700 pl-8">
                                  {comment.text}
                                </p>
                              </div>
                            ))}

                            <div className="flex gap-2 mt-4">
                              <input
                                type="text"
                                value={commentTexts[post.id] || ""}
                                onChange={(e) =>
                                  setCommentTexts({
                                    ...commentTexts,
                                    [post.id]: e.target.value,
                                  })
                                }
                                placeholder="Write a comment..."
                                className="flex-1 px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition bg-white shadow-sm"
                                onKeyPress={(e) =>
                                  e.key === "Enter" && handleAddComment(post.id)
                                }
                              />
                              <button
                                onClick={() => handleAddComment(post.id)}
                                className="px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-md hover:shadow-lg"
                              >
                                <Send size={18} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200 p-8">
                <div className="mb-6">
                  <h2 className="text-3xl font-bold text-slate-900 mb-2">
                    {editingPostId ? "Edit Your Post" : "Create New Post"}
                  </h2>
                  <p className="text-slate-600">
                    {editingPostId
                      ? "Update your post content"
                      : "Share your thoughts with the community"}
                  </p>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-3">
                      Post Title
                    </label>
                    <input
                      type="text"
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      className="w-full px-4 py-3.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition bg-white shadow-sm text-lg font-medium"
                      placeholder="Enter an engaging title..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-3">
                      Content
                    </label>
                    <textarea
                      value={postDescription}
                      onChange={(e) => setPostDescription(e.target.value)}
                      className="w-full px-4 py-3.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition bg-white shadow-sm min-h-48 resize-y"
                      placeholder="Write your post content here..."
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={handleCreateOrUpdatePost}
                      disabled={loading}
                      className="flex-1 px-6 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <Loader2 className="animate-spin" size={20} />
                      ) : editingPostId ? (
                        <>
                          <Edit size={20} />
                          Save Changes
                        </>
                      ) : (
                        <>
                          <Plus size={20} />
                          Publish Post
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setView("feed");
                        setEditingPostId(null);
                        setPostTitle("");
                        setPostDescription("");
                      }}
                      className="px-6 py-3.5 bg-slate-100 text-slate-700 rounded-xl font-semibold hover:bg-slate-200 transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="hidden lg:block lg:col-span-4 space-y-6">
            {/* Stats Card */}
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200 p-6">
              <h3 className="font-bold text-slate-900 mb-4">Community Stats</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                      <FileText className="text-blue-600" size={20} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Total Posts</p>
                      <p className="text-xl font-bold text-slate-900">
                        {posts.length}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                      <MessageCircle className="text-emerald-600" size={20} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Comments</p>
                      <p className="text-xl font-bold text-slate-900">
                        {posts.reduce(
                          (acc, post) => acc + (post.comments?.length || 0),
                          0
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-pink-100 rounded-xl flex items-center justify-center">
                      <Heart className="text-pink-600" size={20} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Reactions</p>
                      <p className="text-xl font-bold text-slate-900">
                        {posts.reduce(
                          (acc, post) => acc + (post.reactions?.length || 0),
                          0
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Trending Topics */}
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200 p-6">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <TrendingUp size={18} className="text-blue-600" />
                Trending Topics
              </h3>
              <div className="space-y-2">
                <button className="w-full text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all group">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700 group-hover:text-blue-600">
                      #Technology
                    </span>
                    <span className="text-xs text-slate-500">124 posts</span>
                  </div>
                </button>
                <button className="w-full text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all group">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700 group-hover:text-blue-600">
                      #Design
                    </span>
                    <span className="text-xs text-slate-500">89 posts</span>
                  </div>
                </button>
                <button className="w-full text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all group">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700 group-hover:text-blue-600">
                      #Business
                    </span>
                    <span className="text-xs text-slate-500">67 posts</span>
                  </div>
                </button>
                <button className="w-full text-left px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all group">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700 group-hover:text-blue-600">
                      #Lifestyle
                    </span>
                    <span className="text-xs text-slate-500">52 posts</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Quick Links */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl shadow-lg p-6 text-white">
              <h3 className="font-bold mb-3">✨ Pro Tip</h3>
              <p className="text-sm text-blue-50 mb-4">
                Engage with the community by commenting on posts and reacting to
                content you enjoy!
              </p>
              <button className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white py-2.5 rounded-xl font-medium transition-all">
                Learn More
              </button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default App;
