import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Lang = "zh" | "en";

const translations = {
  zh: {
    appName: "LUCE STUDIO",
    appTagline: "陶瓷艺术 · 库存管理",
    dashboard: "概览",
    inventory: "库存",
    sales: "销售",
    history: "记录",
    inventoryValue: "库存总值",
    totalRevenue: "总销售额",
    todaySales: "今日销售",
    lowStock: "低库存",
    items: "件商品",
    lowStockAlerts: "低库存预警",
    onlyLeft: "仅剩",
    pieces: "件",
    recentSales: "最近销售",
    seeAll: "查看全部",
    noSales: "暂无销售记录",
    quickActions: "快捷操作",
    addProduct: "添加商品",
    recordSale: "记录销售",
    inventoryOverview: "库存概览",
    searchPieces: "搜索商品...",
    noProductsFound: "未找到商品",
    addFirstPiece: "添加您的第一件陶瓷作品",
    newProduct: "新增商品",
    productName: "商品名称",
    category: "类别",
    description: "描述（选填）",
    descriptionPlaceholder: "描述这件作品...",
    costPrice: "成本价（¥）",
    salePrice: "售价（¥）",
    quantity: "数量",
    lowStockAlert: "低库存预警数",
    profitMargin: "利润率",
    saveProduct: "保存商品",
    productAdded: "商品已添加",
    productAddedMsg: "已添加到库存",
    done: "完成",
    selectProduct: "选择商品",
    noProductsInStock: "无库存商品",
    customPrice: "自定义价格（选填）",
    defaultPrice: "默认",
    customerName: "客户姓名（选填）",
    walkIn: "散客",
    note: "备注（选填）",
    notePlaceholder: "画廊，活动，定制...",
    total: "合计",
    saleRecorded: "销售已记录",
    saleRecordedMsg: "已记录销售",
    pleaseSelectProduct: "请选择商品",
    quantityAtLeast: "数量至少为1",
    onlyInStock: "库存仅剩",
    quantityRequired: "请输入数量",
    validPriceRequired: "请输入有效售价",
    nameRequired: "请输入名称",
    deleteProduct: "删除商品",
    deleteProductConfirm: "从库存中删除此商品？",
    deleteSale: "删除销售",
    deleteSaleConfirm: "删除此销售记录？",
    cancel: "取消",
    delete: "删除",
    stockQuantity: "库存数量",
    alertBelow: "低于",
    alertWhen: "时提醒",
    recordASale: "记录销售",
    inStock: "有库存",
    lowStockBadge: "库存不足",
    outOfStock: "已售罄",
    saveChanges: "保存修改",
    productNotFound: "商品未找到",
    goBack: "返回",
    allTime: "全部",
    today: "今天",
    thisWeek: "本周",
    totalRevenueFilter: "总销售额",
    todayRevenue: "今日销售额",
    weekRevenue: "本周销售额",
    transactions: "笔交易",
    transaction: "笔交易",
    salePrice2: "售价",
    costPrice2: "成本",
    margin: "利润率",
    language: "语言",
    switchLang: "English",
    historyEmpty: "暂无操作记录",
    historyEmptyDesc: "所有操作将在此记录",
    actionSaleAdded: "记录销售",
    actionSaleDeleted: "删除销售",
    actionProductAdded: "添加商品",
    actionProductDeleted: "删除商品",
    actionProductUpdated: "更新商品",
    actionStockAdjusted: "调整库存",
    stockIncreased: "增加库存",
    stockDecreased: "减少库存",
  },
  en: {
    appName: "LUCE STUDIO",
    appTagline: "Ceramic Art · Stock Manager",
    dashboard: "Dashboard",
    inventory: "Inventory",
    sales: "Sales",
    history: "History",
    inventoryValue: "Inventory Value",
    totalRevenue: "Total Revenue",
    todaySales: "Today's Sales",
    lowStock: "Low Stock",
    items: "items",
    lowStockAlerts: "Low Stock Alerts",
    onlyLeft: "only",
    pieces: "left",
    recentSales: "Recent Sales",
    seeAll: "See all",
    noSales: "No sales yet",
    quickActions: "Quick Actions",
    addProduct: "Add Product",
    recordSale: "Record Sale",
    inventoryOverview: "Inventory Overview",
    searchPieces: "Search pieces...",
    noProductsFound: "No products found",
    addFirstPiece: "Add your first ceramic piece",
    newProduct: "New Product",
    productName: "Product Name",
    category: "Category",
    description: "Description (optional)",
    descriptionPlaceholder: "Describe the piece...",
    costPrice: "Cost Price (¥)",
    salePrice: "Sale Price (¥)",
    quantity: "Quantity",
    lowStockAlert: "Low Stock Alert",
    profitMargin: "Profit Margin",
    saveProduct: "Save Product",
    productAdded: "Product Added",
    productAddedMsg: "has been added to inventory",
    done: "Done",
    selectProduct: "Select Product",
    noProductsInStock: "No products in stock",
    customPrice: "Custom Price (optional)",
    defaultPrice: "Default",
    customerName: "Customer Name (optional)",
    walkIn: "Walk-in",
    note: "Note (optional)",
    notePlaceholder: "Gallery, event, commission...",
    total: "Total",
    saleRecorded: "Sale Recorded",
    saleRecordedMsg: "sale logged",
    pleaseSelectProduct: "Please select a product",
    quantityAtLeast: "Quantity must be at least 1",
    onlyInStock: "Only",
    quantityRequired: "Quantity required",
    validPriceRequired: "Valid sale price required",
    nameRequired: "Name is required",
    deleteProduct: "Delete Product",
    deleteProductConfirm: "Remove this product from inventory?",
    deleteSale: "Delete Sale",
    deleteSaleConfirm: "Remove this sale record?",
    cancel: "Cancel",
    delete: "Delete",
    stockQuantity: "Stock Quantity",
    alertBelow: "Alert when below",
    alertWhen: "",
    recordASale: "Record a Sale",
    inStock: "In Stock",
    lowStockBadge: "Low Stock",
    outOfStock: "Out of Stock",
    saveChanges: "Save Changes",
    productNotFound: "Product not found",
    goBack: "Go back",
    allTime: "All Time",
    today: "Today",
    thisWeek: "This Week",
    totalRevenueFilter: "Total Revenue",
    todayRevenue: "Today's Revenue",
    weekRevenue: "Week's Revenue",
    transactions: "transactions",
    transaction: "transaction",
    salePrice2: "Sale",
    costPrice2: "Cost",
    margin: "Margin",
    language: "Language",
    switchLang: "中文",
    historyEmpty: "No history yet",
    historyEmptyDesc: "All actions will be recorded here",
    actionSaleAdded: "Sale Recorded",
    actionSaleDeleted: "Sale Deleted",
    actionProductAdded: "Product Added",
    actionProductDeleted: "Product Deleted",
    actionProductUpdated: "Product Updated",
    actionStockAdjusted: "Stock Adjusted",
    stockIncreased: "Stock increased",
    stockDecreased: "Stock decreased",
  },
} as const;

export type Translations = typeof translations.zh;

interface LanguageContextType {
  lang: Lang;
  t: Translations;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);
const LANG_KEY = "@luce_lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("zh");

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY).then((v) => {
      if (v === "en" || v === "zh") setLang(v);
    });
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next = prev === "zh" ? "en" : "zh";
      AsyncStorage.setItem(LANG_KEY, next);
      return next;
    });
  }, []);

  const t = translations[lang];

  return (
    <LanguageContext.Provider value={{ lang, t, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used within LanguageProvider");
  return ctx;
}
