import { create } from "zustand";

export interface StaffProfile {
  id: string;
  name: string;
  role: string;
  email: string;
  photo: string;
}

export const staffProfiles: StaffProfile[] = [
  {
    id: "chuka",
    name: "Chuka Rolad",
    role: "MD / CEO",
    email: "chuka.rolad@roladops.com",
    photo:
      "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=400&fit=crop&q=80",
  },
  {
    id: "adaobi",
    name: "Adaobi Rolad",
    role: "Administrator",
    email: "adaobi.rolad@roladops.com",
    photo:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop&q=80",
  },
  {
    id: "ngozi",
    name: "Ngozi Eze",
    role: "Accounts Lead",
    email: "ngozi.eze@roladops.com",
    photo:
      "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop&q=80",
  },
  {
    id: "david",
    name: "David Adekunle",
    role: "Project Manager",
    email: "david.adekunle@roladops.com",
    photo:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&h=400&fit=crop&q=80",
  },
  // {
  //   id: "funmi",
  //   name: "Funmi Ojo",
  //   role: "HR Officer",
  //   email: "funmi.ojo@roladops.com",
  //   photo:
  //     "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=400&h=400&fit=crop&q=80",
  // },
  {
    id: "zainab",
    name: "Zainab Yusuf",
    role: "Client Relations Officer",
    email: "zainab.yusuf@roladops.com",
    photo:
      "https://images.unsplash.com/photo-1607746882042-944635dfe10e?w=400&h=400&fit=crop&q=80",
  },
  {
    id: "tayo",
    name: "Tayo Bankole",
    role: "Sales Officer",
    email: "tayo.bankole@roladops.com",
    photo:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&q=80",
  },
  {
    id: "chidinma",
    name: "Chidinma Okafor",
    role: "Marketing Officer",
    email: "chidinma.okafor@roladops.com",
    photo:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop&q=80",
  },
];

interface AuthState {
  user: StaffProfile | null;
  isAuthenticated: boolean;
  login: (profile: StaffProfile) => void;
  logout: () => void;
}

// Support loading from localStorage to keep session across refreshes if needed, or default
const savedUser = localStorage.getItem("rolad_ops_user");
const initialUser = savedUser ? JSON.parse(savedUser) : null;

export const useAuthStore = create<AuthState>((set) => ({
  user: initialUser,
  isAuthenticated: !!initialUser,
  login: (profile) => {
    localStorage.setItem("rolad_ops_user", JSON.stringify(profile));
    set({ user: profile, isAuthenticated: true });
  },
  logout: () => {
    localStorage.removeItem("rolad_ops_user");
    set({ user: null, isAuthenticated: false });
  },
}));
