import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  DEFAULT_ORGANIZATION_CONFIG,
  type OrganizationConfig,
} from '../config/organization';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { SEED_BLOG_POSTS, SEED_GALLERY_ITEMS } from '../lib/seedData';
import { sanitizeRichHtml, slugify } from '../lib/sanitize';
import type {
  BlogPost,
  ContactMessage,
  GalleryItem,
  NewsletterSubscriber,
} from '../types/content';

interface DataContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  loadingPublic: boolean;
  settings: OrganizationConfig;
  posts: BlogPost[];
  publishedPosts: BlogPost[];
  gallery: GalleryItem[];
  publishedGallery: GalleryItem[];
  messages: ContactMessage[];
  subscribers: NewsletterSubscriber[];
  hasSeededInDb: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  seedDatabaseWithSamples: () => Promise<void>;
  savePost: (post: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<string>;
  deletePost: (postId: string) => Promise<void>;
  saveGalleryItem: (
    item: Omit<GalleryItem, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  deleteGalleryItem: (itemId: string) => Promise<void>;
  reorderGalleryItem: (itemId: string, direction: 'up' | 'down') => Promise<void>;
  submitContactMessage: (payload: {
    name: string;
    email: string;
    phone: string;
    subject: ContactMessage['subject'];
    message: string;
    websiteHoneypot?: string;
    turnstileToken?: string;
  }) => Promise<{ notified: boolean }>;
  markMessageRead: (messageId: string, isRead: boolean) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  subscribeNewsletter: (email: string) => Promise<void>;
  saveSettings: (nextSettings: OrganizationConfig) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

function formatTimestamp(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  const maybeTs = val as Timestamp;
  if (typeof maybeTs.toDate === 'function') {
    return maybeTs.toDate().toISOString();
  }
  return new Date().toISOString();
}

function createSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [settings, setSettings] = useState<OrganizationConfig>(DEFAULT_ORGANIZATION_CONFIG);
  const [dbPosts, setDbPosts] = useState<BlogPost[]>([]);
  const [dbGallery, setDbGallery] = useState<GalleryItem[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);

  // Track Firebase Auth state & verify admin eligibility
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        if (nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
          setIsAdmin(true);
        } else {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
            setIsAdmin(adminSnap.exists());
          } catch {
            setIsAdmin(false);
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Load public organization settings
  useEffect(() => {
    const settingsRef = doc(db, 'settings', 'organization');
    const unsubscribe = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setSettings({
            ...DEFAULT_ORGANIZATION_CONFIG,
            phone: String(d.phone || DEFAULT_ORGANIZATION_CONFIG.phone),
            whatsappNumber: String(d.whatsappNumber || DEFAULT_ORGANIZATION_CONFIG.whatsappNumber),
            email: String(d.email || DEFAULT_ORGANIZATION_CONFIG.email),
            website: String(d.website || DEFAULT_ORGANIZATION_CONFIG.website),
            address:
              !d.address ||
              String(d.address).includes('Plot 14, Community Health Drive, Ikeja, Lagos')
                ? DEFAULT_ORGANIZATION_CONFIG.address
                : String(d.address),
            workingHours: String(d.workingHours || DEFAULT_ORGANIZATION_CONFIG.workingHours),
            facebookUrl: String(d.facebookUrl || DEFAULT_ORGANIZATION_CONFIG.facebookUrl),
            instagramUrl: String(d.instagramUrl || DEFAULT_ORGANIZATION_CONFIG.instagramUrl),
            twitterUrl: String(d.twitterUrl || DEFAULT_ORGANIZATION_CONFIG.twitterUrl),
            linkedinUrl: String(d.linkedinUrl || DEFAULT_ORGANIZATION_CONFIG.linkedinUrl),
            impactMembersReached: Number(
              d.impactMembersReached ?? DEFAULT_ORGANIZATION_CONFIG.impactMembersReached
            ),
            impactScreenings: Number(
              d.impactScreenings ?? DEFAULT_ORGANIZATION_CONFIG.impactScreenings
            ),
            impactChildrenReached: Number(
              d.impactChildrenReached ?? DEFAULT_ORGANIZATION_CONFIG.impactChildrenReached
            ),
            impactPartnersVolunteers: Number(
              d.impactPartnersVolunteers ?? DEFAULT_ORGANIZATION_CONFIG.impactPartnersVolunteers
            ),
            logoUrl: String(d.logoUrl || DEFAULT_ORGANIZATION_CONFIG.logoUrl),
            heroImageUrl: String(d.heroImageUrl || DEFAULT_ORGANIZATION_CONFIG.heroImageUrl),
            aboutImageUrl: String(d.aboutImageUrl || DEFAULT_ORGANIZATION_CONFIG.aboutImageUrl),
            teamPhoto1: String(d.teamPhoto1 ?? DEFAULT_ORGANIZATION_CONFIG.teamPhoto1),
            teamPhoto2: String(d.teamPhoto2 ?? DEFAULT_ORGANIZATION_CONFIG.teamPhoto2),
            teamPhoto3: String(d.teamPhoto3 ?? DEFAULT_ORGANIZATION_CONFIG.teamPhoto3),
            teamPhoto4: String(d.teamPhoto4 ?? DEFAULT_ORGANIZATION_CONFIG.teamPhoto4),
          });
        }
      },
      (error) => {
        console.warn('Settings listener warning:', error.message);
      }
    );
    return () => unsubscribe();
  }, []);

  // Load posts & gallery (admin sees all statuses; public queries only published docs)
  useEffect(() => {
    if (!authReady) return;
    setLoadingPublic(true);

    const postsQuery = isAdmin
      ? collection(db, 'posts')
      : query(collection(db, 'posts'), where('status', '==', 'published'));

    const galleryQuery = isAdmin
      ? collection(db, 'gallery')
      : query(collection(db, 'gallery'), where('published', '==', true));

    let postsLoaded = false;
    let galleryLoaded = false;
    const markDone = () => {
      if (postsLoaded && galleryLoaded) setLoadingPublic(false);
    };

    const unsubPosts = onSnapshot(
      postsQuery,
      (snap) => {
        const items: BlogPost[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title || ''),
            slug: String(d.slug || ''),
            excerpt: String(d.excerpt || ''),
            content: String(d.content || ''),
            featuredImage: String(d.featuredImage || ''),
            category: d.category,
            tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
            author: String(d.author || 'Silver Health Team'),
            authorRole: String(d.authorRole || ''),
            status: d.status || 'published',
            featured: Boolean(d.featured),
            metaTitle: String(d.metaTitle || ''),
            metaDescription: String(d.metaDescription || ''),
            publishedAt: String(d.publishedAt || formatTimestamp(d.createdAt)),
            createdAt: formatTimestamp(d.createdAt),
            updatedAt: formatTimestamp(d.updatedAt),
          };
        });
        items.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
        setDbPosts(items);
        postsLoaded = true;
        markDone();
      },
      (error) => {
        postsLoaded = true;
        markDone();
        handleFirestoreError(error, OperationType.LIST, 'posts');
      }
    );

    const unsubGallery = onSnapshot(
      galleryQuery,
      (snap) => {
        const items: GalleryItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            imageUrl: String(d.imageUrl || ''),
            thumbnailUrl: String(d.thumbnailUrl || d.imageUrl || ''),
            caption: String(d.caption || ''),
            category: d.category,
            location: String(d.location || ''),
            eventDate: String(d.eventDate || ''),
            featured: Boolean(d.featured),
            sortOrder: Number(d.sortOrder ?? 0),
            published: Boolean(d.published),
            createdAt: formatTimestamp(d.createdAt),
            updatedAt: formatTimestamp(d.updatedAt),
          };
        });
        items.sort((a, b) => a.sortOrder - b.sortOrder);
        setDbGallery(items);
        galleryLoaded = true;
        markDone();
      },
      (error) => {
        galleryLoaded = true;
        markDone();
        handleFirestoreError(error, OperationType.LIST, 'gallery');
      }
    );

    return () => {
      unsubPosts();
      unsubGallery();
    };
  }, [authReady, isAdmin]);

  // Admin-only listeners for private messages & newsletter subscribers
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setMessages([]);
      setSubscribers([]);
      return;
    }

    const unsubMessages = onSnapshot(
      collection(db, 'messages'),
      (snap) => {
        const items: ContactMessage[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name || ''),
            email: String(d.email || ''),
            phone: String(d.phone || ''),
            subject: d.subject || 'General Enquiry',
            message: String(d.message || ''),
            isRead: Boolean(d.isRead),
            createdAt: formatTimestamp(d.createdAt),
          };
        });
        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setMessages(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'messages');
      }
    );

    const unsubSubs = onSnapshot(
      collection(db, 'newsletter'),
      (snap) => {
        const items: NewsletterSubscriber[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            email: String(d.email || ''),
            createdAt: formatTimestamp(d.createdAt),
          };
        });
        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setSubscribers(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'newsletter');
      }
    );

    return () => {
      unsubMessages();
      unsubSubs();
    };
  }, [authReady, isAdmin]);

  // Merge database items with graceful seeded defaults when DB is empty
  const hasSeededInDb = dbPosts.length > 0 || dbGallery.length > 0;
  const posts = useMemo(() => (dbPosts.length > 0 ? dbPosts : SEED_BLOG_POSTS), [dbPosts]);
  const gallery = useMemo(() => (dbGallery.length > 0 ? dbGallery : SEED_GALLERY_ITEMS), [dbGallery]);

  const publishedPosts = useMemo(() => {
    const now = Date.now();
    return posts.filter((post) => {
      if (post.status === 'published') return true;
      if (post.status === 'scheduled' && new Date(post.publishedAt).getTime() <= now) return true;
      return false;
    });
  }, [posts]);

  const publishedGallery = useMemo(
    () => gallery.filter((item) => item.published),
    [gallery]
  );

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleAuthProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const seedDatabaseWithSamples = useCallback(async () => {
    if (!isAdmin) throw new Error('Admin access is required to initialize sample content.');

    const existingPosts = await getDocs(collection(db, 'posts'));
    if (existingPosts.empty) {
      for (const p of SEED_BLOG_POSTS) {
        const docId = p.id;
        try {
          await setDoc(doc(db, 'posts', docId), {
            title: p.title.slice(0, 180),
            slug: slugify(p.slug),
            excerpt: p.excerpt.slice(0, 600),
            content: sanitizeRichHtml(p.content).slice(0, 60000),
            featuredImage: p.featuredImage.slice(0, 2000),
            category: p.category,
            tags: p.tags.slice(0, 10),
            author: p.author.slice(0, 120),
            authorRole: p.authorRole.slice(0, 120),
            status: p.status,
            featured: Boolean(p.featured),
            metaTitle: p.metaTitle.slice(0, 160),
            metaDescription: p.metaDescription.slice(0, 320),
            publishedAt: p.publishedAt,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `posts/${docId}`);
        }
      }
    }

    const existingGallery = await getDocs(collection(db, 'gallery'));
    if (existingGallery.empty) {
      for (const g of SEED_GALLERY_ITEMS) {
        const docId = g.id;
        try {
          await setDoc(doc(db, 'gallery', docId), {
            imageUrl: g.imageUrl.slice(0, 2000),
            thumbnailUrl: g.thumbnailUrl.slice(0, 2000),
            caption: g.caption.slice(0, 300),
            category: g.category,
            location: g.location.slice(0, 160),
            eventDate: g.eventDate.slice(0, 40),
            featured: Boolean(g.featured),
            sortOrder: Math.round(g.sortOrder),
            published: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `gallery/${docId}`);
        }
      }
    }

    const settingsSnap = await getDoc(doc(db, 'settings', 'organization'));
    if (!settingsSnap.exists()) {
      try {
        await setDoc(doc(db, 'settings', 'organization'), {
          phone: DEFAULT_ORGANIZATION_CONFIG.phone,
          whatsappNumber: DEFAULT_ORGANIZATION_CONFIG.whatsappNumber,
          email: DEFAULT_ORGANIZATION_CONFIG.email,
          website: DEFAULT_ORGANIZATION_CONFIG.website,
          address: DEFAULT_ORGANIZATION_CONFIG.address,
          workingHours: DEFAULT_ORGANIZATION_CONFIG.workingHours,
          facebookUrl: DEFAULT_ORGANIZATION_CONFIG.facebookUrl,
          instagramUrl: DEFAULT_ORGANIZATION_CONFIG.instagramUrl,
          twitterUrl: DEFAULT_ORGANIZATION_CONFIG.twitterUrl,
          linkedinUrl: DEFAULT_ORGANIZATION_CONFIG.linkedinUrl,
          impactMembersReached: Math.round(DEFAULT_ORGANIZATION_CONFIG.impactMembersReached),
          impactScreenings: Math.round(DEFAULT_ORGANIZATION_CONFIG.impactScreenings),
          impactChildrenReached: Math.round(DEFAULT_ORGANIZATION_CONFIG.impactChildrenReached),
          impactPartnersVolunteers: Math.round(DEFAULT_ORGANIZATION_CONFIG.impactPartnersVolunteers),
          logoUrl: DEFAULT_ORGANIZATION_CONFIG.logoUrl,
          heroImageUrl: DEFAULT_ORGANIZATION_CONFIG.heroImageUrl,
          aboutImageUrl: DEFAULT_ORGANIZATION_CONFIG.aboutImageUrl,
          teamPhoto1: DEFAULT_ORGANIZATION_CONFIG.teamPhoto1,
          teamPhoto2: DEFAULT_ORGANIZATION_CONFIG.teamPhoto2,
          teamPhoto3: DEFAULT_ORGANIZATION_CONFIG.teamPhoto3,
          teamPhoto4: DEFAULT_ORGANIZATION_CONFIG.teamPhoto4,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'settings/organization');
      }
    }
  }, [isAdmin]);

  const savePost = useCallback(
    async (post: Omit<BlogPost, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const cleanSlug = slugify(post.slug || post.title) || `post-${Date.now()}`;
      const cleanTags = post.tags
        .map((t) => t.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 10);

      const basePayload = {
        title: post.title.trim().slice(0, 180),
        slug: cleanSlug.slice(0, 160),
        excerpt: post.excerpt.trim().slice(0, 600),
        content: sanitizeRichHtml(post.content).slice(0, 60000),
        featuredImage: post.featuredImage.trim().slice(0, 2000),
        category: post.category,
        tags: cleanTags,
        author: post.author.trim().slice(0, 120) || 'Silver Health Team',
        authorRole: post.authorRole.trim().slice(0, 120),
        status: post.status,
        featured: Boolean(post.featured),
        metaTitle: (post.metaTitle.trim() || post.title.trim()).slice(0, 160),
        metaDescription: (post.metaDescription.trim() || post.excerpt.trim()).slice(0, 320),
        publishedAt: (post.publishedAt || new Date().toISOString()).slice(0, 64),
        updatedAt: serverTimestamp(),
      };

      const isUpdatingExistingDbDoc =
        existingId && dbPosts.some((existing) => existing.id === existingId);

      if (isUpdatingExistingDbDoc && existingId) {
        try {
          await updateDoc(doc(db, 'posts', existingId), basePayload);
          return existingId;
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `posts/${existingId}`);
        }
      }

      const newId = existingId && /^[a-zA-Z0-9_-]{1,128}$/.test(existingId)
        ? existingId
        : createSafeDocId('post');
      try {
        await setDoc(doc(db, 'posts', newId), {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
        return newId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `posts/${newId}`);
      }
    },
    [dbPosts]
  );

  const deletePost = useCallback(async (postId: string) => {
    try {
      await deleteDoc(doc(db, 'posts', postId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
    }
  }, []);

  const saveGalleryItem = useCallback(
    async (item: Omit<GalleryItem, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const basePayload = {
        imageUrl: item.imageUrl.trim().slice(0, 2000),
        thumbnailUrl: (item.thumbnailUrl.trim() || item.imageUrl.trim()).slice(0, 2000),
        caption: item.caption.trim().slice(0, 300),
        category: item.category,
        location: item.location.trim().slice(0, 160),
        eventDate: item.eventDate.trim().slice(0, 40),
        featured: Boolean(item.featured),
        sortOrder: Math.max(0, Math.min(100000, Math.round(item.sortOrder))),
        published: Boolean(item.published),
        updatedAt: serverTimestamp(),
      };

      const isUpdatingDbDoc = existingId && dbGallery.some((g) => g.id === existingId);

      if (isUpdatingDbDoc && existingId) {
        try {
          await updateDoc(doc(db, 'gallery', existingId), basePayload);
          return existingId;
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `gallery/${existingId}`);
        }
      }

      const newId =
        existingId && /^[a-zA-Z0-9_-]{1,128}$/.test(existingId)
          ? existingId
          : createSafeDocId('gal');
      try {
        await setDoc(doc(db, 'gallery', newId), {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
        return newId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `gallery/${newId}`);
      }
    },
    [dbGallery]
  );

  const deleteGalleryItem = useCallback(async (itemId: string) => {
    try {
      await deleteDoc(doc(db, 'gallery', itemId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `gallery/${itemId}`);
    }
  }, []);

  const reorderGalleryItem = useCallback(
    async (itemId: string, direction: 'up' | 'down') => {
      const list = [...dbGallery].sort((a, b) => a.sortOrder - b.sortOrder);
      const index = list.findIndex((item) => item.id === itemId);
      if (index < 0) return;
      const swapIndex = direction === 'up' ? index - 1 : index + 1;
      if (swapIndex < 0 || swapIndex >= list.length) return;

      const current = list[index];
      const target = list[swapIndex];
      const currentOrder = Math.round(current.sortOrder);
      const targetOrder = Math.round(target.sortOrder === currentOrder ? currentOrder + (direction === 'up' ? -1 : 1) : target.sortOrder);

      try {
        await Promise.all([
          updateDoc(doc(db, 'gallery', current.id), {
            sortOrder: Math.max(0, targetOrder),
            updatedAt: serverTimestamp(),
          }),
          updateDoc(doc(db, 'gallery', target.id), {
            sortOrder: Math.max(0, currentOrder),
            updatedAt: serverTimestamp(),
          }),
        ]);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `gallery/${itemId}`);
      }
    },
    [dbGallery]
  );

  const submitContactMessage = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      subject: ContactMessage['subject'];
      message: string;
      websiteHoneypot?: string;
      turnstileToken?: string;
    }) => {
      // 1. Validate & rate-limit on Express API + send Resend email notifications if configured
      const notifyRes = await fetch('/api/contact/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const notifyData = (await notifyRes.json().catch(() => ({}))) as {
        ok?: boolean;
        notified?: boolean;
        error?: string;
      };

      if (!notifyRes.ok) {
        throw new Error(notifyData.error || 'Could not send your message. Please try again.');
      }

      // If honeypot tripped, silently succeed without saving spam
      if (payload.websiteHoneypot && payload.websiteHoneypot.trim().length > 0) {
        return { notified: false };
      }

      // 2. Persist message to Firestore /messages collection
      const messageId = createSafeDocId('msg');
      try {
        await setDoc(doc(db, 'messages', messageId), {
          name: payload.name.trim().slice(0, 120),
          email: payload.email.trim().slice(0, 160),
          phone: payload.phone.trim().slice(0, 40),
          subject: payload.subject,
          message: payload.message.trim().slice(0, 4000),
          isRead: false,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `messages/${messageId}`);
      }

      return { notified: Boolean(notifyData.notified) };
    },
    []
  );

  const markMessageRead = useCallback(async (messageId: string, isRead: boolean) => {
    try {
      await updateDoc(doc(db, 'messages', messageId), { isRead });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `messages/${messageId}`);
    }
  }, []);

  const deleteMessage = useCallback(async (messageId: string) => {
    try {
      await deleteDoc(doc(db, 'messages', messageId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `messages/${messageId}`);
    }
  }, []);

  const subscribeNewsletter = useCallback(async (email: string) => {
    const cleanEmail = email.trim().toLowerCase().slice(0, 160);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    const subId = createSafeDocId('sub');
    try {
      await setDoc(doc(db, 'newsletter', subId), {
        email: cleanEmail,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `newsletter/${subId}`);
    }
  }, []);

  const saveSettings = useCallback(async (nextSettings: OrganizationConfig) => {
    const payload = {
      phone: nextSettings.phone.trim().slice(0, 40),
      whatsappNumber: nextSettings.whatsappNumber.replace(/[^0-9]/g, '').slice(0, 30),
      email: nextSettings.email.trim().slice(0, 160),
      website: nextSettings.website.trim().slice(0, 160),
      address: nextSettings.address.trim().slice(0, 300),
      workingHours: nextSettings.workingHours.trim().slice(0, 200),
      facebookUrl: nextSettings.facebookUrl.trim().slice(0, 300),
      instagramUrl: nextSettings.instagramUrl.trim().slice(0, 300),
      twitterUrl: nextSettings.twitterUrl.trim().slice(0, 300),
      linkedinUrl: nextSettings.linkedinUrl.trim().slice(0, 300),
      impactMembersReached: Math.max(0, Math.round(nextSettings.impactMembersReached)),
      impactScreenings: Math.max(0, Math.round(nextSettings.impactScreenings)),
      impactChildrenReached: Math.max(0, Math.round(nextSettings.impactChildrenReached)),
      impactPartnersVolunteers: Math.max(0, Math.round(nextSettings.impactPartnersVolunteers)),
      logoUrl: (nextSettings.logoUrl || DEFAULT_ORGANIZATION_CONFIG.logoUrl).trim().slice(0, 2000),
      heroImageUrl: (nextSettings.heroImageUrl || DEFAULT_ORGANIZATION_CONFIG.heroImageUrl)
        .trim()
        .slice(0, 2000),
      aboutImageUrl: (nextSettings.aboutImageUrl || DEFAULT_ORGANIZATION_CONFIG.aboutImageUrl)
        .trim()
        .slice(0, 2000),
      teamPhoto1: (nextSettings.teamPhoto1 || '').trim().slice(0, 2000),
      teamPhoto2: (nextSettings.teamPhoto2 || '').trim().slice(0, 2000),
      teamPhoto3: (nextSettings.teamPhoto3 || '').trim().slice(0, 2000),
      teamPhoto4: (nextSettings.teamPhoto4 || '').trim().slice(0, 2000),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'settings', 'organization'), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/organization');
    }
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      loadingPublic,
      settings,
      posts,
      publishedPosts,
      gallery,
      publishedGallery,
      messages,
      subscribers,
      hasSeededInDb,
      signInWithGoogle,
      signInWithEmail,
      requestPasswordReset,
      logout,
      seedDatabaseWithSamples,
      savePost,
      deletePost,
      saveGalleryItem,
      deleteGalleryItem,
      reorderGalleryItem,
      submitContactMessage,
      markMessageRead,
      deleteMessage,
      subscribeNewsletter,
      saveSettings,
    }),
    [
      user,
      authReady,
      isAdmin,
      loadingPublic,
      settings,
      posts,
      publishedPosts,
      gallery,
      publishedGallery,
      messages,
      subscribers,
      hasSeededInDb,
      signInWithGoogle,
      signInWithEmail,
      requestPasswordReset,
      logout,
      seedDatabaseWithSamples,
      savePost,
      deletePost,
      saveGalleryItem,
      deleteGalleryItem,
      reorderGalleryItem,
      submitContactMessage,
      markMessageRead,
      deleteMessage,
      subscribeNewsletter,
      saveSettings,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
