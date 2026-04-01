import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface CustomCategory {
  id: string;
  name: string;
  imageUri?: string;
}

const DEFAULT_CATEGORIES: CustomCategory[] = [
  { id: "Bowl", name: "Bowl", imageUri: undefined },
  { id: "Vase", name: "Vase", imageUri: undefined },
  { id: "Plate", name: "Plate", imageUri: undefined },
  { id: "Mug", name: "Mug", imageUri: undefined },
  { id: "Sculpture", name: "Sculpture", imageUri: undefined },
  { id: "Tile", name: "Tile", imageUri: undefined },
  { id: "Other", name: "Other", imageUri: undefined },
];

interface CategoryContextType {
  categories: CustomCategory[];
  addCategory: (cat: Omit<CustomCategory, "id">) => void;
  updateCategory: (id: string, updates: Partial<CustomCategory>) => void;
  deleteCategory: (id: string) => void;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);
const CATEGORIES_KEY = "@luce_categories";

function uid() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function CategoryProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<CustomCategory[]>(DEFAULT_CATEGORIES);

  useEffect(() => {
    AsyncStorage.getItem(CATEGORIES_KEY).then((raw) => {
      if (raw) {
        try {
          setCategories(JSON.parse(raw));
        } catch {}
      } else {
        AsyncStorage.setItem(CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
      }
    });
  }, []);

  const save = useCallback(async (cats: CustomCategory[]) => {
    setCategories(cats);
    await AsyncStorage.setItem(CATEGORIES_KEY, JSON.stringify(cats));
  }, []);

  const addCategory = useCallback(
    (cat: Omit<CustomCategory, "id">) => {
      const newCat: CustomCategory = { ...cat, id: uid() };
      save([...categories, newCat]);
    },
    [categories, save]
  );

  const updateCategory = useCallback(
    (id: string, updates: Partial<CustomCategory>) => {
      save(categories.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    },
    [categories, save]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      save(categories.filter((c) => c.id !== id));
    },
    [categories, save]
  );

  return (
    <CategoryContext.Provider value={{ categories, addCategory, updateCategory, deleteCategory }}>
      {children}
    </CategoryContext.Provider>
  );
}

export function useCategories() {
  const ctx = useContext(CategoryContext);
  if (!ctx) throw new Error("useCategories must be used within CategoryProvider");
  return ctx;
}
