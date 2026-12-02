import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MailOpen,
  Menu,
  Plus,
  Search,
  Settings as SettingsIcon,
  Star,
  Trash2,
  UploadCloud,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  BLOG_CATEGORIES,
  DEFAULT_ORGANIZATION_CONFIG,
  GALLERY_CATEGORIES,
  TEAM_MEMBERS,
  type BlogCategory,
  type GalleryCategory,
  type OrganizationConfig,
} from '../config/organization';
import { useData } from '../context/DataContext';
import { BrandLogo } from '../components/BrandLogo';
import { SafeImage } from '../components/SafeImage';
import { RichTextEditor } from '../components/RichTextEditor';
import { sanitizeRichHtml, slugify } from '../lib/sanitize';
import { uploadProcessedImage, validateAndCompressImage } from '../lib/imageProcessor';
import { usePageSEO } from '../lib/seo';
import type { BlogPost, GalleryItem, PostStatus } from '../types/content';

type AdminTab = 'overview' | 'posts' | 'gallery' | 'messages' | 'settings';

interface UploadQueueItem {
  localId: string;
  fileName: string;
  progress: number;
  status: 'compressing' | 'uploading' | 'ready' | 'error';
  error?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  caption: string;
  category: GalleryCategory;
  location: string;
  eventDate: string;
  featured: boolean;
  savedSizeKb?: number;
}

const EMPTY_POST_DRAFT: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt'> = {
  title: '',
  slug: '',
  excerpt: '',
  content: '<p></p>',
  featuredImage: '',
  category: 'Preventive Health',
  tags: [],
  author: 'Silver Health Team',
  authorRole: 'Health Education Team',
  status: 'draft',
  featured: false,
  metaTitle: '',
  metaDescription: '',
  publishedAt: new Date().toISOString().slice(0, 16),
};

export function AdminPage() {
  const {
    user,
    authReady,
    isAdmin,
    adminLabel,
    adminAuthMode,
    posts,
    gallery,
    messages,
    subscribers,
    settings,
    hasSeededInDb,
    getAdminAuthToken,
    setupAdminCredentials,
    loginWithUsername,
    signInWithGoogle,
    logout,
    seedDatabaseWithSamples,
    savePost,
    deletePost,
    saveGalleryItem,
    deleteGalleryItem,
    reorderGalleryItem,
    markMessageRead,
    deleteMessage,
    saveSettings,
  } = useData();

  usePageSEO({
    title: 'Admin Dashboard',
    description: 'Secure staff administration area for Silver Health Awareness Initiative.',
  });

  // Auth screen state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Dashboard navigation state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Blog management state
  const [postSearch, setPostSearch] = useState('');
  const [postStatusFilter, setPostStatusFilter] = useState<'all' | PostStatus>('all');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [postForm, setPostForm] = useState(EMPTY_POST_DRAFT);
  const [tagsInput, setTagsInput] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [savingPost, setSavingPost] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [featuredUploading, setFeaturedUploading] = useState(false);
  const featuredFileRef = useRef<HTMLInputElement | null>(null);

  // Gallery management state
  const [dragOver, setDragOver] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [editingGallery, setEditingGallery] = useState<GalleryItem | null>(null);
  const [replacingGalleryImage, setReplacingGalleryImage] = useState(false);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);
  const galleryReplaceFileRef = useRef<HTMLInputElement | null>(null);

  // Messages state
  const [messageFilter, setMessageFilter] = useState<'all' | 'unread'>('all');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<OrganizationConfig>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const getIdToken = async (): Promise<string | null> => {
    return getAdminAuthToken();
  };

  const unreadCount = useMemo(() => messages.filter((m) => !m.isRead).length, [messages]);
  const publishedPostCount = useMemo(
    () => posts.filter((p) => p.status === 'published').length,
    [posts]
  );
  const featuredGalleryCount = useMemo(
    () => gallery.filter((g) => g.featured).length,
    [gallery]
  );

  const filteredPosts = useMemo(() => {
    const q = postSearch.trim().toLowerCase();
    return posts.filter((p) => {
      const matchStatus = postStatusFilter === 'all' || p.status === postStatusFilter;
      const matchQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [posts, postSearch, postStatusFilter]);

  const filteredMessages = useMemo(() => {
    return messageFilter === 'unread' ? messages.filter((m) => !m.isRead) : messages;
  }, [messages, messageFilter]);

  // Auth handlers
  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUsernameAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const cleanUser = loginUsername.trim();
    if (!cleanUser) {
      setAuthError('Please enter your admin username.');
      return;
    }

    if (adminAuthMode === 'setup_required') {
      if (loginPassword.length < 8) {
        setAuthError('Password must be at least 8 characters long.');
        return;
      }
      if (loginPassword !== confirmPassword) {
        setAuthError('Passwords do not match. Please re-enter them.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      if (adminAuthMode === 'setup_required') {
        await setupAdminCredentials(cleanUser, loginPassword);
      } else {
        await loginWithUsername(cleanUser, loginPassword);
      }
      setLoginPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      await seedDatabaseWithSamples();
      showToast('success', 'Sample blog posts, gallery items, and settings saved to your database.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not seed database.');
    } finally {
      setSeeding(false);
    }
  };

  // Blog editor handlers
  const openNewPostEditor = () => {
    setEditingPostId(null);
    setPostForm({
      ...EMPTY_POST_DRAFT,
      publishedAt: new Date().toISOString().slice(0, 16),
    });
    setTagsInput('');
    setSlugManuallyEdited(false);
    setIsEditorOpen(true);
  };

  const openEditPostEditor = (post: BlogPost) => {
    setEditingPostId(post.id);
    setPostForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      featuredImage: post.featuredImage,
      category: post.category,
      tags: post.tags,
      author: post.author,
      authorRole: post.authorRole,
      status: post.status,
      featured: post.featured,
      metaTitle: post.metaTitle,
      metaDescription: post.metaDescription,
      publishedAt: post.publishedAt.slice(0, 16),
    });
    setTagsInput(post.tags.join(', '));
    setSlugManuallyEdited(true);
    setIsEditorOpen(true);
  };

  const handleFeaturedImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeaturedUploading(true);
    try {
      const processed = await validateAndCompressImage(file);
      const token = await getIdToken();
      if (!token) throw new Error('Admin session expired. Please sign in again.');
      const uploaded = await uploadProcessedImage(processed, token);
      setPostForm((prev) => ({ ...prev, featuredImage: uploaded.imageUrl }));
      showToast('success', 'Featured image compressed and uploaded.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Featured image upload failed.');
    } finally {
      setFeaturedUploading(false);
      if (featuredFileRef.current) featuredFileRef.current.value = '';
    }
  };

  const handleSavePost = async (overrideStatus?: PostStatus) => {
    const nextStatus = overrideStatus || postForm.status;
    if (postForm.title.trim().length < 2) {
      showToast('error', 'Please enter a post title (at least 2 characters).');
      return;
    }
    if (postForm.excerpt.trim().length < 1) {
      showToast('error', 'Please add a short excerpt for the blog listing card.');
      return;
    }
    if (postForm.content.replace(/<[^>]+>/g, '').trim().length < 5) {
      showToast('error', 'Please write some article content before saving.');
      return;
    }

    setSavingPost(true);
    try {
      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10);

      const isoPublishedAt = postForm.publishedAt
        ? new Date(postForm.publishedAt).toISOString()
        : new Date().toISOString();

      await savePost(
        {
          ...postForm,
          slug: slugify(postForm.slug || postForm.title),
          tags: parsedTags,
          status: nextStatus,
          publishedAt: isoPublishedAt,
        },
        editingPostId || undefined
      );
      setIsEditorOpen(false);
      setEditingPostId(null);
      showToast(
        'success',
        nextStatus === 'published'
          ? 'Blog post published!'
          : nextStatus === 'scheduled'
          ? 'Blog post scheduled.'
          : 'Draft saved.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save blog post.');
    } finally {
      setSavingPost(false);
    }
  };

  const handleTogglePostStatus = async (post: BlogPost) => {
    const nextStatus: PostStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      await savePost({ ...post, status: nextStatus }, post.id);
      showToast(
        'success',
        nextStatus === 'published' ? `"${post.title}" published.` : `"${post.title}" unpublished.`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update post status.');
    }
  };

  const handleDeletePost = async (post: BlogPost) => {
    if (post.isSeeded && !hasSeededInDb) {
      showToast('error', 'Initialize sample content to the database first to manage seeded posts.');
      return;
    }
    try {
      await deletePost(post.id);
      showToast('success', 'Blog post deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not delete post.');
    }
  };

  // Multi-file Gallery Upload with compression, thumbnail generation, and progress tracking
  const processSelectedGalleryFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const token = await getIdToken();
    if (!token) {
      showToast('error', 'Please sign in as an admin before uploading images.');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    for (const file of files) {
      const localId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const defaultCaption = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');

      setUploadQueue((prev) => [
        {
          localId,
          fileName: file.name,
          progress: 10,
          status: 'compressing',
          caption: defaultCaption,
          category: 'Community Outreach',
          location: 'Ibadan',
          eventDate: today,
          featured: true,
        },
        ...prev,
      ]);

      try {
        const processed = await validateAndCompressImage(file);
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.localId === localId
              ? {
                  ...q,
                  status: 'uploading',
                  progress: 30,
                  savedSizeKb: Math.max(1, Math.round(processed.compressedSize / 1024)),
                }
              : q
          )
        );

        const uploaded = await uploadProcessedImage(processed, token, (pct) => {
          setUploadQueue((prev) =>
            prev.map((q) =>
              q.localId === localId ? { ...q, progress: Math.max(30, pct) } : q
            )
          );
        });

        setUploadQueue((prev) =>
          prev.map((q) =>
            q.localId === localId
              ? {
                  ...q,
                  status: 'ready',
                  progress: 100,
                  imageUrl: uploaded.imageUrl,
                  thumbnailUrl: uploaded.thumbnailUrl,
                }
              : q
          )
        );
      } catch (err) {
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.localId === localId
              ? {
                  ...q,
                  status: 'error',
                  error: err instanceof Error ? err.message : 'Upload failed',
                }
              : q
          )
        );
      }
    }
  };

  const handlePublishQueuedItem = async (item: UploadQueueItem) => {
    if (!item.imageUrl || !item.thumbnailUrl) return;
    if (!item.caption.trim()) {
      showToast('error', 'Please enter a caption before adding the photo to the gallery.');
      return;
    }
    try {
      const maxOrder = gallery.reduce((acc, g) => Math.max(acc, g.sortOrder), 0);
      await saveGalleryItem({
        imageUrl: item.imageUrl,
        thumbnailUrl: item.thumbnailUrl,
        caption: item.caption.trim(),
        category: item.category,
        location: item.location.trim(),
        eventDate: item.eventDate.trim(),
        featured: item.featured,
        sortOrder: maxOrder + 1,
        published: true,
      });
      setUploadQueue((prev) => prev.filter((q) => q.localId !== item.localId));
      showToast('success', 'Photo added to the live gallery!');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not save gallery item.');
    }
  };

  const handleUpdateGalleryModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGallery) return;
    try {
      await saveGalleryItem(
        {
          imageUrl: editingGallery.imageUrl,
          thumbnailUrl: editingGallery.thumbnailUrl,
          caption: editingGallery.caption,
          category: editingGallery.category,
          location: editingGallery.location,
          eventDate: editingGallery.eventDate,
          featured: editingGallery.featured,
          sortOrder: editingGallery.sortOrder,
          published: editingGallery.published,
        },
        editingGallery.id
      );
      setEditingGallery(null);
      showToast('success', 'Gallery photo updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update photo.');
    }
  };

  const handleToggleGalleryFeatured = async (item: GalleryItem) => {
    try {
      await saveGalleryItem({ ...item, featured: !item.featured }, item.id);
      showToast(
        'success',
        !item.featured ? 'Photo featured on homepage.' : 'Photo removed from homepage preview.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update featured state.');
    }
  };

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveSettings(settingsForm);
      showToast('success', 'Organization settings, website pictures & impact numbers saved!');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  type SectionImageField =
    | 'logoUrl'
    | 'heroImageUrl'
    | 'aboutImageUrl'
    | 'teamPhoto1'
    | 'teamPhoto2'
    | 'teamPhoto3'
    | 'teamPhoto4';

  const handleReplaceSectionImage = async (field: SectionImageField, file: File) => {
    setUploadingSlot(field);
    try {
      const processed = await validateAndCompressImage(file);
      const token = await getIdToken();
      if (!token) throw new Error('Admin session expired. Please sign in again.');
      const uploaded = await uploadProcessedImage(processed, token);
      const updated = { ...settingsForm, [field]: uploaded.imageUrl };
      setSettingsForm(updated);
      await saveSettings(updated);
      showToast('success', 'Picture uploaded and updated live on the website!');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not replace picture.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleResetSectionImage = async (field: SectionImageField) => {
    const defaultVal = DEFAULT_ORGANIZATION_CONFIG[field];
    const updated = { ...settingsForm, [field]: defaultVal };
    setSettingsForm(updated);
    try {
      await saveSettings(updated);
      showToast('success', 'Picture reset to default.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not reset picture.');
    }
  };

  const handleReplaceGalleryPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingGallery) return;
    setReplacingGalleryImage(true);
    try {
      const processed = await validateAndCompressImage(file);
      const token = await getIdToken();
      if (!token) throw new Error('Admin session expired. Please sign in again.');
      const uploaded = await uploadProcessedImage(processed, token);
      setEditingGallery((g) =>
        g ? { ...g, imageUrl: uploaded.imageUrl, thumbnailUrl: uploaded.thumbnailUrl } : null
      );
      showToast('success', 'New photo ready! Click "Save Changes" to publish.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not replace photo.');
    } finally {
      setReplacingGalleryImage(false);
      if (galleryReplaceFileRef.current) galleryReplaceFileRef.current.value = '';
    }
  };

  // Loading auth state
  if (!authReady || adminAuthMode === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F0]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#E8923A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#1F2A5C]">Checking admin session...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated or Unauthorized view
  if (!isAdmin) {
    const isFirstRunSetup = adminAuthMode === 'setup_required';
    return (
      <div className="min-h-screen bg-[#FFF8F0] flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 border border-[#E8923A]/20 shadow-xs">
          <div className="flex justify-center mb-6">
            <Link to="/">
              <BrandLogo size="md" />
            </Link>
          </div>

          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-[#1F2A5C]">
              {isFirstRunSetup ? 'Set Up Staff Admin Login' : 'Staff Admin Portal'}
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              {isFirstRunSetup
                ? 'Create your administrator username and password once to unlock the Silver Health dashboard.'
                : 'Sign in with your administrator username and password to manage blog posts, gallery photos, messages, and site settings.'}
            </p>
          </div>

          <div className="space-y-5">
            {user && !isAdmin && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed flex items-center justify-between gap-3">
                <span>
                  Signed in Google account (<strong>{user.email}</strong>) is not an admin. Sign in
                  with your admin username below.
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="shrink-0 font-semibold underline cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs leading-relaxed"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleUsernameAuth} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold text-[#1F2A5C] mb-1"
                >
                  Username
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="silverhealth"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#1F2A5C] focus:border-[#E8923A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#1F2A5C] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-300 text-sm text-[#1F2A5C] focus:border-[#E8923A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1F2A5C] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isFirstRunSetup && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-xs font-semibold text-[#1F2A5C] mb-1"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-password-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-[#1F2A5C] focus:border-[#E8923A] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 px-4 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Please wait...'
                  : isFirstRunSetup
                  ? 'Save Admin Credentials & Sign In'
                  : 'Sign In to Dashboard'}
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink-0 mx-3 text-xs text-slate-400">or</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <button
              type="button"
              disabled={authLoading}
              onClick={handleGoogleLogin}
              className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-[#1F2A5C] font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              Sign in with Google Admin Account
            </button>

            <div className="text-center pt-1">
              <Link to="/" className="text-xs text-slate-500 hover:text-[#1F2A5C]">
                Return to Website
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const SIDEBAR_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'posts', label: 'Blog Posts', icon: FileText, count: posts.length },
    { id: 'gallery', label: 'Gallery', icon: ImageIcon, count: gallery.length },
    { id: 'messages', label: 'Messages', icon: Inbox, count: unreadCount },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-[#FFF8F0]/55 flex flex-col lg:flex-row text-[#1F2A5C]">
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-30 bg-[#1F2A5C] text-white px-4 h-16 flex items-center justify-between">
        <BrandLogo size="sm" variant="light" />
        <button
          type="button"
          onClick={() => setMobileNavOpen((o) => !o)}
          aria-label="Toggle admin sidebar"
          className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
        >
          {mobileNavOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'block' : 'hidden'
        } lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#1F2A5C] text-white lg:min-h-screen`}
      >
        <div className="hidden lg:flex items-center px-6 h-20 border-b border-white/10">
          <BrandLogo size="sm" variant="light" />
        </div>

        <nav className="p-4 space-y-1 flex-1" aria-label="Admin sections">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setIsEditorOpen(false);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E8923A] text-white'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="text-xs font-bold tabular-nums opacity-90">{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 text-xs">
          <div className="px-3 py-2 rounded-lg bg-white/5 text-white/80 truncate">
            {adminLabel}
          </div>
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-white/80 hover:bg-white/10 hover:text-white transition-colors font-medium"
          >
            <ExternalLink className="w-4 h-4" />
            View Public Website
          </Link>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-white/80 hover:bg-red-500/20 hover:text-white transition-colors font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 p-4 sm:p-8 lg:p-10 max-w-6xl">
        {/* Feedback Toast */}
        {toast && (
          <div
            role="status"
            className={`mb-6 p-4 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${
              toast.type === 'success'
                ? 'bg-[#EEF7E9] border-[#6DBE45]/40 text-[#2E5E18]'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span className="flex items-center gap-2">
              {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#4E962C]" />}
              {toast.text}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2A5C]">Admin Overview</h1>
                <p className="text-sm text-slate-600 mt-1">
                  Manage your health awareness articles, outreach gallery, messages, and impact
                  numbers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('posts');
                  openNewPostEditor();
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                New Blog Post
              </button>
            </div>

            {!hasSeededInDb && (
              <div className="p-6 rounded-2xl bg-white border border-[#E8923A]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Database className="w-5 h-5 text-[#E8923A] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-base font-bold text-[#1F2A5C]">
                      Save Starter Content to Your Live Database
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      The website is currently showing the 3 starter blog posts and 6 outreach
                      photos. Save them to Firestore in one click so you can edit, reorder, or
                      unpublish them anytime.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedDatabase}
                  className="px-5 py-2.5 rounded-lg bg-[#1F2A5C] hover:bg-[#151D42] text-white text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {seeding ? 'Saving...' : 'Initialize Database Content'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white rounded-2xl p-6 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500">Blog Posts</p>
                <p className="text-3xl font-bold text-[#1F2A5C] mt-2 tabular-nums">
                  {posts.length}
                </p>
                <p className="text-xs text-[#4E962C] font-medium mt-1">
                  {publishedPostCount} published
                </p>
              </div>
              <div className="bg-white rounded-2xl p-6 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500">Gallery Images</p>
                <p className="text-3xl font-bold text-[#1F2A5C] mt-2 tabular-nums">
                  {gallery.length}
                </p>
                <p className="text-xs text-[#E8923A] font-medium mt-1">
                  {featuredGalleryCount} featured on homepage
                </p>
              </div>
              <div className="bg-white rounded-2xl p-6 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500">Unread Messages</p>
                <p className="text-3xl font-bold text-[#1F2A5C] mt-2 tabular-nums">
                  {unreadCount}
                </p>
                <p className="text-xs text-slate-500 mt-1">{messages.length} total enquiries</p>
              </div>
              <div className="bg-white rounded-2xl p-6 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500">Newsletter Subscribers</p>
                <p className="text-3xl font-bold text-[#1F2A5C] mt-2 tabular-nums">
                  {subscribers.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">Community mailing list</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('gallery');
                }}
                className="text-left p-6 rounded-2xl bg-white border border-slate-200 hover:border-[#E8923A] transition-colors cursor-pointer"
              >
                <UploadCloud className="w-6 h-6 text-[#E8923A] mb-3" />
                <h3 className="font-bold text-[#1F2A5C]">Upload Outreach Photos</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Drag and drop multiple photos with automatic compression and homepage featuring.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('messages')}
                className="text-left p-6 rounded-2xl bg-white border border-slate-200 hover:border-[#E8923A] transition-colors cursor-pointer"
              >
                <Inbox className="w-6 h-6 text-[#6DBE45] mb-3" />
                <h3 className="font-bold text-[#1F2A5C]">Review Contact Submissions</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Read volunteer requests, partnership proposals, and donor enquiries.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="text-left p-6 rounded-2xl bg-white border border-slate-200 hover:border-[#E8923A] transition-colors cursor-pointer"
              >
                <SettingsIcon className="w-6 h-6 text-[#1F2A5C] mb-3" />
                <h3 className="font-bold text-[#1F2A5C]">Update Impact Counters</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Keep contact details, office hours, social links, and reach statistics up to date.
                </p>
              </button>
            </div>
          </div>
        )}

        {/* BLOG POSTS TAB */}
        {activeTab === 'posts' && (
          <div className="space-y-6">
            {!isEditorOpen ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-[#1F2A5C]">Blog Posts</h1>
                    <p className="text-sm text-slate-600">
                      Create, preview, publish, schedule, or unpublish health awareness articles.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewPostEditor}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white text-sm font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Create New Post
                  </button>
                </div>

                {/* Search & Filter */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={postSearch}
                      onChange={(e) => setPostSearch(e.target.value)}
                      placeholder="Search posts by title, category, or author..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200">
                    {(['all', 'published', 'draft', 'scheduled'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setPostStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                          postStatusFilter === st
                            ? 'bg-[#1F2A5C] text-white'
                            : 'text-slate-600 hover:text-[#1F2A5C]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Posts List */}
                <div className="space-y-3">
                  {filteredPosts.map((post) => (
                    <div
                      key={post.id}
                      className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-20 h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200">
                          <SafeImage
                            src={post.featuredImage}
                            alt={post.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                            <span
                              className={`font-semibold capitalize ${
                                post.status === 'published'
                                  ? 'text-[#4E962C]'
                                  : post.status === 'scheduled'
                                  ? 'text-[#E8923A]'
                                  : 'text-slate-500'
                              }`}
                            >
                              {post.status}
                            </span>
                            <span aria-hidden="true">&middot;</span>
                            <span>{post.category}</span>
                            <span aria-hidden="true">&middot;</span>
                            <span>{post.author}</span>
                          </div>
                          <h2 className="text-base font-bold text-[#1F2A5C] truncate">
                            {post.title}
                          </h2>
                          <p className="text-xs text-slate-500 truncate mt-0.5">/blog/{post.slug}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditPostEditor(post)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:border-[#1F2A5C] text-xs font-semibold text-[#1F2A5C] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePostStatus(post)}
                          className="px-3.5 py-2 rounded-lg bg-[#FFF8F0] hover:bg-[#E8923A] text-[#1F2A5C] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {post.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          aria-label={`Delete ${post.title}`}
                          className="p-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              /* Post Editor */
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <h1 className="text-xl font-bold text-[#1F2A5C]">
                    {editingPostId ? 'Edit Blog Post' : 'Create New Blog Post'}
                  </h1>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#1F2A5C] hover:bg-[#FFF8F0] cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      Full Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditorOpen(false)}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-[#1F2A5C] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                      Post Title *
                    </label>
                    <input
                      type="text"
                      maxLength={180}
                      value={postForm.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setPostForm((prev) => ({
                          ...prev,
                          title,
                          slug: slugManuallyEdited ? prev.slug : slugify(title),
                        }));
                      }}
                      placeholder="e.g. 5 Everyday Habits for a Stronger Heart"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                      URL Slug (auto-generated, editable) *
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={postForm.slug}
                      onChange={(e) => {
                        setSlugManuallyEdited(true);
                        setPostForm((prev) => ({ ...prev, slug: slugify(e.target.value) }));
                      }}
                      placeholder="everyday-habits-stronger-heart"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                      Category
                    </label>
                    <select
                      value={postForm.category}
                      onChange={(e) =>
                        setPostForm((prev) => ({
                          ...prev,
                          category: e.target.value as BlogCategory,
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {BLOG_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                      Author Name
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={postForm.author}
                      onChange={(e) => setPostForm((prev) => ({ ...prev, author: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                      Publish Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      value={postForm.publishedAt}
                      onChange={(e) =>
                        setPostForm((prev) => ({ ...prev, publishedAt: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                      Tags (comma separated, max 10)
                    </label>
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="Preventive Health, Screenings, Family Wellness"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                      Featured Image
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={postForm.featuredImage}
                        onChange={(e) =>
                          setPostForm((prev) => ({ ...prev, featuredImage: e.target.value }))
                        }
                        placeholder="/uploads/... or upload a file"
                        className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                      />
                      <button
                        type="button"
                        disabled={featuredUploading}
                        onClick={() => featuredFileRef.current?.click()}
                        className="px-4 py-2.5 rounded-lg bg-[#FFF8F0] border border-[#E8923A]/40 text-xs font-semibold text-[#1F2A5C] hover:bg-[#E8923A] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {featuredUploading ? 'Uploading...' : 'Upload'}
                      </button>
                      <input
                        ref={featuredFileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFeaturedImageUpload}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                    Short Excerpt *
                  </label>
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={postForm.excerpt}
                    onChange={(e) => setPostForm((prev) => ({ ...prev, excerpt: e.target.value }))}
                    placeholder="A warm 1–2 sentence summary shown on the blog listing card."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                    Article Body *
                  </label>
                  <RichTextEditor
                    value={postForm.content}
                    onChange={(html) => setPostForm((prev) => ({ ...prev, content: html }))}
                    getIdToken={getIdToken}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                      SEO Meta Title (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={postForm.metaTitle}
                      onChange={(e) =>
                        setPostForm((prev) => ({ ...prev, metaTitle: e.target.value }))
                      }
                      placeholder="Defaults to post title"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2A5C] mb-1.5">
                      SEO Meta Description (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={320}
                      value={postForm.metaDescription}
                      onChange={(e) =>
                        setPostForm((prev) => ({ ...prev, metaDescription: e.target.value }))
                      }
                      placeholder="Defaults to post excerpt"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-[#1F2A5C] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={postForm.featured}
                      onChange={(e) =>
                        setPostForm((prev) => ({ ...prev, featured: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#E8923A]"
                    />
                    Highlight as Featured Post at top of Blog
                  </label>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={savingPost}
                      onClick={() => handleSavePost('draft')}
                      className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-[#1F2A5C] hover:bg-slate-50 cursor-pointer disabled:opacity-60"
                    >
                      Save as Draft
                    </button>
                    <button
                      type="button"
                      disabled={savingPost}
                      onClick={() => handleSavePost('scheduled')}
                      className="px-4 py-2.5 rounded-lg bg-[#1F2A5C] hover:bg-[#151D42] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      Schedule
                    </button>
                    <button
                      type="button"
                      disabled={savingPost}
                      onClick={() => handleSavePost('published')}
                      className="px-5 py-2.5 rounded-lg bg-[#6DBE45] hover:bg-[#4E962C] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {savingPost ? 'Saving...' : 'Publish Now'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* GALLERY TAB */}
        {activeTab === 'gallery' && (
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl font-bold text-[#1F2A5C]">Gallery Management</h1>
              <p className="text-sm text-slate-600 mt-1">
                Upload single or multiple outreach photos (JPG, PNG, WebP up to 5MB each). Photos are
                compressed and thumbnailed automatically for fast Nigerian mobile loading.
              </p>
            </div>

            {/* Drag and Drop Uploader */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files) {
                  processSelectedGalleryFiles(e.dataTransfer.files);
                }
              }}
              className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                dragOver
                  ? 'border-[#E8923A] bg-[#FFF8F0]'
                  : 'border-slate-300 bg-white hover:border-[#E8923A]/70'
              }`}
            >
              <UploadCloud className="w-10 h-10 text-[#E8923A] mx-auto mb-3" />
              <p className="text-base font-bold text-[#1F2A5C]">
                Drag and drop outreach photos here
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-5">
                Supports JPG, PNG, WebP · Maximum 5MB per photo · Multiple files allowed
              </p>
              <button
                type="button"
                onClick={() => galleryFileRef.current?.click()}
                className="px-5 py-2.5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white text-sm font-semibold cursor-pointer"
              >
                Choose Photos from Device
              </button>
              <input
                ref={galleryFileRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  if (e.target.files) processSelectedGalleryFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {/* Upload Queue */}
            {uploadQueue.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-base font-bold text-[#1F2A5C]">
                  Uploaded Photos Ready to Publish ({uploadQueue.length})
                </h2>
                {uploadQueue.map((item) => (
                  <div
                    key={item.localId}
                    className="bg-white rounded-2xl p-5 border border-[#E8923A]/35 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {item.thumbnailUrl && (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.fileName}
                            className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                          />
                        )}
                        <div>
                          <p className="text-sm font-bold text-[#1F2A5C]">{item.fileName}</p>
                          <p className="text-xs text-slate-500">
                            {item.status === 'compressing' && 'Compressing & creating thumbnail...'}
                            {item.status === 'uploading' && `Uploading... ${item.progress}%`}
                            {item.status === 'ready' &&
                              `Optimized (${item.savedSizeKb} KB) · Fill in details below & save`}
                            {item.status === 'error' && (
                              <span className="text-red-700 font-semibold">{item.error}</span>
                            )}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setUploadQueue((prev) => prev.filter((q) => q.localId !== item.localId))
                        }
                        className="text-xs text-slate-500 hover:text-red-700 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>

                    {item.status !== 'ready' && item.status !== 'error' && (
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#6DBE45] transition-all duration-200"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}

                    {item.status === 'ready' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Caption *
                          </label>
                          <input
                            type="text"
                            maxLength={300}
                            value={item.caption}
                            onChange={(e) =>
                              setUploadQueue((prev) =>
                                prev.map((q) =>
                                  q.localId === item.localId
                                    ? { ...q, caption: e.target.value }
                                    : q
                                )
                              )
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Category
                          </label>
                          <select
                            value={item.category}
                            onChange={(e) =>
                              setUploadQueue((prev) =>
                                prev.map((q) =>
                                  q.localId === item.localId
                                    ? { ...q, category: e.target.value as GalleryCategory }
                                    : q
                                )
                              )
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                          >
                            {GALLERY_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Location
                          </label>
                          <input
                            type="text"
                            maxLength={160}
                            value={item.location}
                            onChange={(e) =>
                              setUploadQueue((prev) =>
                                prev.map((q) =>
                                  q.localId === item.localId
                                    ? { ...q, location: e.target.value }
                                    : q
                                )
                              )
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Event Date
                          </label>
                          <input
                            type="date"
                            value={item.eventDate}
                            onChange={(e) =>
                              setUploadQueue((prev) =>
                                prev.map((q) =>
                                  q.localId === item.localId
                                    ? { ...q, eventDate: e.target.value }
                                    : q
                                )
                              )
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                        <div className="flex items-end sm:col-span-2 lg:col-span-3 justify-between gap-3">
                          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F2A5C] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.featured}
                              onChange={(e) =>
                                setUploadQueue((prev) =>
                                  prev.map((q) =>
                                    q.localId === item.localId
                                      ? { ...q, featured: e.target.checked }
                                      : q
                                  )
                                )
                              }
                              className="w-4 h-4 accent-[#E8923A]"
                            />
                            Feature on Homepage Gallery Preview
                          </label>
                          <button
                            type="button"
                            onClick={() => handlePublishQueuedItem(item)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6DBE45] hover:bg-[#4E962C] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            Add to Gallery
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Existing Gallery Items */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {gallery.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-200 flex flex-col"
                >
                  <div className="aspect-[4/3] overflow-hidden relative">
                    <SafeImage
                      src={item.thumbnailUrl || item.imageUrl}
                      alt={item.caption}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex flex-col flex-1 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-[#4E962C]">{item.category}</span>
                      <span>{item.eventDate}</span>
                    </div>
                    <p className="text-sm font-medium text-[#1F2A5C] line-clamp-2 flex-1">
                      {item.caption}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{item.location}</p>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleGalleryFeatured(item)}
                          title={item.featured ? 'Featured on Homepage' : 'Mark as Featured'}
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            item.featured
                              ? 'bg-[#FFF8F0] border-[#E8923A] text-[#E8923A]'
                              : 'border-slate-200 text-slate-400 hover:text-[#E8923A]'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${item.featured ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0 || !hasSeededInDb}
                          onClick={() => reorderGalleryItem(item.id, 'up')}
                          title="Move Earlier"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-35 hover:border-[#1F2A5C] cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === gallery.length - 1 || !hasSeededInDb}
                          onClick={() => reorderGalleryItem(item.id, 'down')}
                          title="Move Later"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-35 hover:border-[#1F2A5C] cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingGallery(item)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#1F2A5C] hover:border-[#1F2A5C] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (item.isSeeded && !hasSeededInDb) {
                              showToast('error', 'Initialize sample content to the database first.');
                              return;
                            }
                            await deleteGalleryItem(item.id);
                            showToast('success', 'Photo deleted from gallery.');
                          }}
                          aria-label="Delete photo"
                          className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MESSAGES TAB */}
        {activeTab === 'messages' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-[#1F2A5C]">Contact Messages</h1>
                <p className="text-sm text-slate-600">
                  Enquiries, volunteer signups, partnership requests, and donations from your
                  website.
                </p>
              </div>
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setMessageFilter('all')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    messageFilter === 'all' ? 'bg-[#1F2A5C] text-white' : 'text-slate-600'
                  }`}
                >
                  All ({messages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMessageFilter('unread')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    messageFilter === 'unread' ? 'bg-[#1F2A5C] text-white' : 'text-slate-600'
                  }`}
                >
                  Unread ({unreadCount})
                </button>
              </div>
            </div>

            {filteredMessages.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center">
                <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-base font-bold text-[#1F2A5C]">No messages to review</p>
                <p className="text-xs text-slate-500 mt-1">
                  New contact form submissions will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-5 sm:p-6 border transition-colors ${
                      msg.isRead
                        ? 'bg-white border-slate-200'
                        : 'bg-[#FFF8F0] border-[#E8923A]/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-[#E8923A]">{msg.subject}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="text-slate-500">
                            {new Date(msg.createdAt).toLocaleString('en-NG')}
                          </span>
                          {!msg.isRead && (
                            <>
                              <span aria-hidden="true">&middot;</span>
                              <span className="font-bold text-[#1F2A5C]">Unread</span>
                            </>
                          )}
                        </div>
                        <h2 className="text-base font-bold text-[#1F2A5C]">{msg.name}</h2>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                          <a href={`mailto:${msg.email}`} className="underline hover:text-[#E8923A]">
                            {msg.email}
                          </a>
                          {msg.phone && <span>{msg.phone}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => markMessageRead(msg.id, !msg.isRead)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#1F2A5C] hover:border-[#1F2A5C] cursor-pointer"
                        >
                          {msg.isRead ? (
                            <>
                              <Mail className="w-3.5 h-3.5" />
                              Mark Unread
                            </>
                          ) : (
                            <>
                              <MailOpen className="w-3.5 h-3.5 text-[#4E962C]" />
                              Mark Read
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteMessage(msg.id);
                            showToast('success', 'Message deleted.');
                          }}
                          aria-label="Delete message"
                          className="p-2 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettingsSubmit} className="space-y-8">
            <div>
              <h1 className="text-2xl font-bold text-[#1F2A5C]">
                Organization Settings &amp; Website Pictures
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Replace pictures across every section of the website and update contact details,
                office address, social links, and homepage impact numbers.
              </p>
            </div>

            {/* Replaceable Website Pictures Section */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-6">
              <div>
                <h2 className="text-base font-bold text-[#1F2A5C]">
                  Website Pictures &amp; Branding
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Upload any JPG, PNG, or WebP picture (max 5MB) to replace images on the Header,
                  Homepage Hero, About Us page, and Team section. Gallery and Blog photos can be
                  replaced in their own tabs.
                </p>
              </div>

              {/* Primary Section Images: Logo, Homepage Hero, About Us */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {(
                  [
                    {
                      field: 'logoUrl' as const,
                      label: 'Official Website Logo',
                      hint: 'Header, Hero, Footer & Admin',
                      contain: true,
                    },
                    {
                      field: 'heroImageUrl' as const,
                      label: 'Homepage Hero Picture',
                      hint: 'Full-width top banner (16:9)',
                      contain: false,
                    },
                    {
                      field: 'aboutImageUrl' as const,
                      label: 'About Us — Who We Are',
                      hint: 'Outreach photo on About page (4:3)',
                      contain: false,
                    },
                  ] as const
                ).map((slot) => (
                  <div
                    key={slot.field}
                    className="rounded-xl border border-slate-200 p-4 flex flex-col gap-3 bg-[#FFF8F0]/40"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#1F2A5C]">{slot.label}</p>
                      <p className="text-[11px] text-slate-500">{slot.hint}</p>
                    </div>
                    <div className="h-32 rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center p-2">
                      <SafeImage
                        src={settingsForm[slot.field]}
                        alt={slot.label}
                        className={
                          slot.contain
                            ? 'max-h-full max-w-full object-contain'
                            : 'w-full h-full object-cover rounded-md'
                        }
                      />
                    </div>
                    <input
                      type="text"
                      value={settingsForm[slot.field]}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, [slot.field]: e.target.value }))
                      }
                      placeholder="Image URL"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <label className="flex-1 text-center px-3 py-2 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white text-xs font-semibold cursor-pointer transition-colors">
                        {uploadingSlot === slot.field ? 'Uploading...' : 'Upload New'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={uploadingSlot !== null}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleReplaceSectionImage(slot.field, f);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleResetSectionImage(slot.field)}
                        className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Team Member Portraits */}
              <div className="pt-4 border-t border-slate-200">
                <h3 className="text-sm font-bold text-[#1F2A5C] mb-1">
                  About Us — Team Member Portraits
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Upload portraits for each team member (defaults to circular initials when blank).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {TEAM_MEMBERS.map((member, idx) => {
                    const field = `teamPhoto${idx + 1}` as
                      | 'teamPhoto1'
                      | 'teamPhoto2'
                      | 'teamPhoto3'
                      | 'teamPhoto4';
                    const currentVal = settingsForm[field];
                    return (
                      <div
                        key={member.id}
                        className="rounded-xl border border-slate-200 p-4 flex flex-col items-center text-center gap-2.5 bg-white"
                      >
                        {currentVal ? (
                          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#E8923A]">
                            <SafeImage
                              src={currentVal}
                              alt={member.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div
                            className={`w-16 h-16 rounded-full ${member.accentBg} text-white font-bold flex items-center justify-center border-2 border-[#E8923A]`}
                          >
                            {member.initials}
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-bold text-[#1F2A5C]">{member.name}</p>
                          <p className="text-[11px] text-slate-500">{member.role}</p>
                        </div>
                        <div className="flex items-center gap-1.5 w-full pt-1">
                          <label className="flex-1 text-center px-2.5 py-1.5 rounded-lg bg-[#FFF8F0] border border-[#E8923A]/40 hover:bg-[#E8923A] text-[#1F2A5C] hover:text-white text-xs font-semibold cursor-pointer transition-colors">
                            {uploadingSlot === field ? 'Uploading...' : 'Upload'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              disabled={uploadingSlot !== null}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleReplaceSectionImage(field, f);
                                e.target.value = '';
                              }}
                              className="hidden"
                            />
                          </label>
                          {currentVal && (
                            <button
                              type="button"
                              onClick={() => handleResetSectionImage(field)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-5">
              <h2 className="text-base font-bold text-[#1F2A5C]">Contact Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.phone}
                    onChange={(e) => setSettingsForm((s) => ({ ...s, phone: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    WhatsApp Number (digits with country code)
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, whatsappNumber: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Official Email
                  </label>
                  <input
                    type="email"
                    required
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm((s) => ({ ...s, email: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Website Display URL
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.website}
                    onChange={(e) => setSettingsForm((s) => ({ ...s, website: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Office Address
                </label>
                <input
                  type="text"
                  value={settingsForm.address}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, address: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Working Hours
                </label>
                <input
                  type="text"
                  value={settingsForm.workingHours}
                  onChange={(e) =>
                    setSettingsForm((s) => ({ ...s, workingHours: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-5">
              <h2 className="text-base font-bold text-[#1F2A5C]">Homepage Impact Counters</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Community Members Reached
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.impactMembersReached}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        impactMembersReached: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Screenings Conducted
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.impactScreenings}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        impactScreenings: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Children Reached
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.impactChildrenReached}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        impactChildrenReached: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Partners &amp; Volunteers
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.impactPartnersVolunteers}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        impactPartnersVolunteers: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-5">
              <h2 className="text-base font-bold text-[#1F2A5C]">Social Media Links</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Facebook URL
                  </label>
                  <input
                    type="url"
                    value={settingsForm.facebookUrl}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, facebookUrl: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    value={settingsForm.instagramUrl}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, instagramUrl: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    X (Twitter) URL
                  </label>
                  <input
                    type="url"
                    value={settingsForm.twitterUrl}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, twitterUrl: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    LinkedIn URL
                  </label>
                  <input
                    type="url"
                    value={settingsForm.linkedinUrl}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, linkedinUrl: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-7 py-3 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingSettings ? 'Saving Settings...' : 'Save All Settings'}
            </button>
          </form>
        )}
      </div>

      {/* Blog Preview Modal */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Blog post preview"
          className="fixed inset-0 z-50 bg-[#151D42]/80 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-10 relative">
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              aria-label="Close preview"
              className="sticky top-0 float-right p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-[#1F2A5C] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <p className="text-xs font-semibold text-[#4E962C] mb-2">{postForm.category}</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2A5C] mb-3">
              {postForm.title || 'Untitled Draft'}
            </h2>
            <p className="text-sm text-slate-600 mb-6">{postForm.excerpt}</p>
            {postForm.featuredImage && (
              <img
                src={postForm.featuredImage}
                alt={postForm.title}
                className="w-full max-h-80 object-cover rounded-xl mb-6"
              />
            )}
            <div
              className="article-prose"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(postForm.content) }}
            />
          </div>
        </div>
      )}

      {/* Gallery Edit Modal */}
      {editingGallery && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit gallery photo"
          className="fixed inset-0 z-50 bg-[#151D42]/80 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleUpdateGalleryModal}
            className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1F2A5C]">Edit Photo Details</h2>
              <button
                type="button"
                onClick={() => setEditingGallery(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Replaceable Gallery Photo Preview */}
            <div className="flex items-center gap-4 p-3 rounded-xl bg-[#FFF8F0] border border-[#E8923A]/25">
              <div className="w-24 h-18 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-white">
                <SafeImage
                  src={editingGallery.thumbnailUrl || editingGallery.imageUrl}
                  alt={editingGallery.caption}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-2 flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#1F2A5C]">Replace Photo File</p>
                <button
                  type="button"
                  disabled={replacingGalleryImage}
                  onClick={() => galleryReplaceFileRef.current?.click()}
                  className="px-3.5 py-1.5 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {replacingGalleryImage ? 'Compressing & Uploading...' : 'Upload Replacement Photo'}
                </button>
                <input
                  ref={galleryReplaceFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleReplaceGalleryPhotoFile}
                  className="hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Caption</label>
              <textarea
                rows={3}
                required
                maxLength={300}
                value={editingGallery.caption}
                onChange={(e) =>
                  setEditingGallery((g) => (g ? { ...g, caption: e.target.value } : null))
                }
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                <select
                  value={editingGallery.category}
                  onChange={(e) =>
                    setEditingGallery((g) =>
                      g ? { ...g, category: e.target.value as GalleryCategory } : null
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Event Date</label>
                <input
                  type="date"
                  value={editingGallery.eventDate}
                  onChange={(e) =>
                    setEditingGallery((g) => (g ? { ...g, eventDate: e.target.value } : null))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
              <input
                type="text"
                maxLength={160}
                value={editingGallery.location}
                onChange={(e) =>
                  setEditingGallery((g) => (g ? { ...g, location: e.target.value } : null))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#1F2A5C] cursor-pointer">
              <input
                type="checkbox"
                checked={editingGallery.featured}
                onChange={(e) =>
                  setEditingGallery((g) => (g ? { ...g, featured: e.target.checked } : null))
                }
                className="w-4 h-4 accent-[#E8923A]"
              />
              Show in Homepage Featured Gallery
            </label>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingGallery(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#E8923A] hover:bg-[#CC7620] text-white text-sm font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
