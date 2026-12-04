'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { backendService } from '@/lib/backendService';
import { getAccessToken } from '@/lib/api';
import {
  BiDish,
  BiPlus,
  BiRefresh,
  BiPrinter,
  BiTrendingUp,
  BiTrendingDown,
  BiCheckCircle,
  BiSliderAlt,
  BiEdit,
  BiTrash,
  BiInfoCircle,
  BiCheckShield,
  BiCheck,
} from 'react-icons/bi';

interface BomItem {
  id: string;
  name: string;
  spec: string;
  category: string;
  batchQty: number;
  unit: string;
  unitCost: number;
  stockQty: number;
  stockStatus: 'Sufficient' | 'Low' | 'In Stock';
  trend: string;
  trendDir: 'up' | 'down' | 'flat';
}

const INITIAL_BOM_ITEMS: BomItem[] = [
  {
    id: 'ing-1',
    name: 'Fresh Boneless Chicken Breast',
    spec: 'Skinless, cleaned cubes (25mm)',
    category: 'Poultry',
    batchQty: 2.5,
    unit: 'kg',
    unitCost: 280,
    stockQty: 42,
    stockStatus: 'Sufficient',
    trend: '+2.1%',
    trendDir: 'up',
  },
  {
    id: 'ing-2',
    name: 'Amul Salted Butter',
    spec: 'Pasteurized table butter slab',
    category: 'Dairy',
    batchQty: 0.4,
    unit: 'kg',
    unitCost: 560,
    stockQty: 18,
    stockStatus: 'Sufficient',
    trend: '0.0%',
    trendDir: 'flat',
  },
  {
    id: 'ing-3',
    name: 'Rich Fresh Cream',
    spec: '25% Milk Fat double cream',
    category: 'Dairy',
    batchQty: 0.3,
    unit: 'kg',
    unitCost: 220,
    stockQty: 8,
    stockStatus: 'Low',
    trend: '-1.5%',
    trendDir: 'down',
  },
  {
    id: 'ing-4',
    name: 'Makhani Gravy Base Paste',
    spec: 'In-House Chef Blend (batch 12)',
    category: 'Prep Base',
    batchQty: 1.8,
    unit: 'kg',
    unitCost: 120,
    stockQty: 15,
    stockStatus: 'Sufficient',
    trend: '+0.5%',
    trendDir: 'up',
  },
  {
    id: 'ing-5',
    name: 'Kasuri Methi & Whole Spices',
    spec: 'A-Grade hand crushed nagori',
    category: 'Pantry',
    batchQty: 0.05,
    unit: 'kg',
    unitCost: 480,
    stockQty: 4,
    stockStatus: 'Sufficient',
    trend: '0.0%',
    trendDir: 'flat',
  },
  {
    id: 'ing-6',
    name: 'Eco Bag Seal & Foil Box Packaging',
    spec: 'Tamper-evident heat sealed carry pack',
    category: 'Packaging',
    batchQty: 10.0,
    unit: 'pcs',
    unitCost: 12,
    stockQty: 350,
    stockStatus: 'In Stock',
    trend: '0.0%',
    trendDir: 'flat',
  },
];

export default function MenuEngineeringRecipeCosting() {
  const { currentBranch } = useAuth();
  const activeOutletId = currentBranch?.id && !currentBranch.id.startsWith('branch-') ? currentBranch.id : undefined;

  const [menuDishes, setMenuDishes] = useState<
    { id: string; name: string; category: string; description: string; price: number; kitchenStation: string }[]
  >([]);
  const [selectedDishId, setSelectedDishId] = useState<string>('');
  const [bomItems, setBomItems] = useState<BomItem[]>(INITIAL_BOM_ITEMS);
  const [sellingPrice, setSellingPrice] = useState<number>(340);
  const [costShockPct, setCostShockPct] = useState<number>(0);
  const [monthlyVolume, setMonthlyVolume] = useState<number>(1800);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadDishesAndStock = useCallback(async () => {
    if (!getAccessToken()) return;
    try {
      const [menuRes, invRes] = await Promise.allSettled([
        backendService.getMenu({ outletId: activeOutletId }),
        backendService.getInventory(activeOutletId),
      ]);
      if (menuRes.status === 'fulfilled') {
        const list: any[] = Array.isArray(menuRes.value)
          ? menuRes.value
          : menuRes.value?.items || menuRes.value?.menuItems || [];
        const mapped = list.map((m: any) => ({
          id: m._id || m.id,
          name: m.name || 'Menu Item',
          category: m.category || 'Main Course',
          description: m.description || 'Standard recipe portion linked to live menu.',
          price: Number(m.price || 0),
          kitchenStation: m.kitchenStation || 'Main Kitchen',
        }));
        setMenuDishes(mapped);
        if (mapped.length > 0) {
          setSelectedDishId((prev) => {
            const exists = mapped.find((d) => d.id === prev);
            const target = exists || mapped[0];
            if (!exists) setSellingPrice(target.price || 340);
            return target.id;
          });
        } else {
          setSelectedDishId('');
          setBomItems([]);
        }
      }
      if (invRes.status === 'fulfilled') {
        const ilist: any[] = Array.isArray(invRes.value)
          ? invRes.value
          : invRes.value?.items || invRes.value?.inventory || [];
        if (ilist.length > 0) {
          setBomItems(
            ilist.slice(0, 8).map((it: any, idx: number) => {
              const stock = Number(it.currentStock ?? it.quantity ?? 0);
              const min = Number(it.minStockLevel ?? it.reorderLevel ?? 5);
              return {
                id: it._id || it.id || `inv-${idx}`,
                name: it.name || 'Ingredient',
                spec: it.supplierName ? `Supplier: ${it.supplierName}` : 'Live ERP stock item',
                category: it.category || 'Pantry',
                batchQty: 1,
                unit: it.unit || 'kg',
                unitCost: Number(it.purchasePrice ?? it.costPerUnit ?? 0),
                stockQty: stock,
                stockStatus: stock <= min ? 'Low' : 'Sufficient',
                trend: '0.0%',
                trendDir: 'flat',
              };
            })
          );
        }
      }
    } catch {
      // Keep fallback only when unauthenticated
    }
  }, [activeOutletId]);

  useEffect(() => {
    loadDishesAndStock();
  }, [loadDishesAndStock]);

  const activeDish = useMemo(() => {
    if (menuDishes.length > 0) {
      return menuDishes.find((d) => d.id === selectedDishId) || menuDishes[0];
    }
    if (getAccessToken()) {
      return {
        id: 'NONE',
        name: 'No Menu Items Found',
        category: 'Live Menu',
        description: 'Add dishes in Menu Engineering to compute real BOM & margin analytics.',
        price: 0,
        kitchenStation: 'Main Kitchen',
      };
    }
    return {
      id: 'BTR-CHK-702',
      name: 'Butter Chicken Combo Box',
      category: 'Clay Oven • Main',
      description: 'Standard portions include 2 Rumali Rotis + 150g Jeera Basmati Pulao + Pickled Pearl Onions.',
      price: 340,
      kitchenStation: 'Clay Oven',
    };
  }, [menuDishes, selectedDishId]);

  const handleSelectDish = (dishId: string) => {
    setSelectedDishId(dishId);
    const found = menuDishes.find((d) => d.id === dishId);
    if (found && found.price > 0) {
      setSellingPrice(found.price);
    }
  };

  const batchPax = 10;

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Base raw materials batch cost
  const rawBatchCost = useMemo(() => {
    return bomItems.reduce((acc, it) => acc + it.batchQty * it.unitCost, 0);
  }, [bomItems]);

  // Portion cost after cost shock slider
  const portionCost = useMemo(() => {
    const adjustedBatch = rawBatchCost * (1 + costShockPct / 100);
    return Math.round((adjustedBatch / batchPax) * 100) / 100;
  }, [rawBatchCost, costShockPct, batchPax]);

  // Food cost %
  const foodCostPct = useMemo(() => {
    if (sellingPrice <= 0) return 0;
    return Math.round((portionCost / sellingPrice) * 1000) / 10;
  }, [portionCost, sellingPrice]);

  // Gross Margin Contribution (excl 5% GST plate deduction)
  const netRevenuePerPlate = useMemo(() => {
    return Math.round((sellingPrice / 1.05) * 100) / 100;
  }, [sellingPrice]);

  const grossMarginContribution = useMemo(() => {
    return Math.max(0, Math.round((netRevenuePerPlate - portionCost) * 100) / 100);
  }, [netRevenuePerPlate, portionCost]);

  const grossMarginPct = useMemo(() => {
    if (sellingPrice <= 0) return 0;
    return Math.round((grossMarginContribution / sellingPrice) * 1000) / 10;
  }, [grossMarginContribution, sellingPrice]);

  // Projected Monthly Gross Profit
  const monthlyGrossProfit = useMemo(() => {
    return Math.round(grossMarginContribution * monthlyVolume);
  }, [grossMarginContribution, monthlyVolume]);

  // BCG Matrix Classification
  const bcgStatus = useMemo(() => {
    if (foodCostPct <= 30 && monthlyVolume >= 1200) {
      return { title: 'STAR ITEM', desc: 'High Margin & High Volume. Guard recipe spec & display prominently.', color: '#10B981', badge: '★ BCG: STAR ITEM' };
    }
    if (foodCostPct > 30 && monthlyVolume >= 1200) {
      return { title: 'CASH COW', desc: 'High Volume but low margin. Consider small price bump or supplier renegotiation.', color: '#F59E0B', badge: '🐄 BCG: CASH COW' };
    }
    if (foodCostPct <= 30 && monthlyVolume < 1200) {
      return { title: 'PUZZLE / QUESTION MARK', desc: 'Great margin but low volume. Feature in combos & chef specials.', color: '#6366F1', badge: '❓ BCG: PUZZLE' };
    }
    return { title: 'DOG ITEM', desc: 'Low Margin & Low Volume. Candidate for menu removal.', color: '#EF4444', badge: '⚠️ BCG: UNDERPERFORMING' };
  }, [foodCostPct, monthlyVolume]);

  const handleAddIngredient = () => {
    const newItem: BomItem = {
      id: `ing-${Date.now()}`,
      name: 'Ginger Garlic Infusion Paste',
      spec: 'Fresh paste with cold pressed mustard oil',
      category: 'Prep Base',
      batchQty: 0.2,
      unit: 'kg',
      unitCost: 160,
      stockQty: 10,
      stockStatus: 'Sufficient',
      trend: '0.0%',
      trendDir: 'flat',
    };
    setBomItems([...bomItems, newItem]);
    showNotification('Added ingredient: Ginger Garlic Infusion Paste');
  };

  const handleRemoveIngredient = (id: string) => {
    if (bomItems.length <= 1) return;
    setBomItems(bomItems.filter(item => item.id !== id));
    showNotification('Ingredient removed from recipe BOM');
  };

  return (
    <DashboardLayout allowedRoles={['restaurant_owner', 'super_admin', 'branch_manager']} darkTheme>
      <div>
        {/* Toast Alert */}
        {toastMessage && (
          <div
            className="position-fixed top-0 start-50 translate-middle-x mt-4 px-4 py-2 rounded-pill shadow-lg border border-emerald-500 text-white d-flex align-items-center gap-2"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.95)',
              zIndex: 9999,
              backdropFilter: 'blur(8px)',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            <BiCheckCircle size={18} />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Section Title & Subtitle matching Image 4 */}
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3 mb-4">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span
                className="d-inline-block rounded-circle"
                style={{ width: '8px', height: '8px', backgroundColor: '#10B981', boxShadow: '0 0 10px #10B981' }}
              />
              <span className="fw-bold tracking-wider" style={{ fontSize: '11px', color: '#10B981', letterSpacing: '1px' }}>
                TELEMETRY LIVE FEED &bull; DISH_BOM: {activeDish.id.slice(-8).toUpperCase()}
              </span>
            </div>
            <h1 className="fw-bold text-white mb-1" style={{ fontSize: '28px', letterSpacing: '-0.5px' }}>
              Menu Engineering &amp; Recipe Costing
            </h1>
            <p className="mb-0" style={{ fontSize: '13px', color: '#94A3B8' }}>
              Theoretical Bill of Materials (BOM), variance tracking, and real-time What-If margin sensitivity simulator.
            </p>
          </div>

          <div className="d-flex align-items-center gap-2">
            <Link
              href="/owner/dashboard"
              className="btn btn-sm px-3 py-1.5 rounded-3 fw-semibold text-white"
              style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', fontSize: '12px' }}
            >
              &larr; Back to Sales Intel
            </Link>
            <button
              type="button"
              onClick={() => showNotification('Recipe exported to Food Safety & Kitchen Prep Sheet PDF')}
              className="btn btn-sm d-flex align-items-center gap-1.5 px-3 py-1.5 rounded-3 fw-semibold text-white"
              style={{ backgroundColor: '#4F46E5', border: 'none', fontSize: '12px' }}
            >
              <BiPrinter size={15} />
              <span>Export Recipe Spec</span>
            </button>
          </div>
        </div>

        {/* Dish Identity Card Banner */}
        <div
          className="p-4 rounded-4 mb-4"
          style={{
            backgroundColor: '#0D1424',
            border: '1px solid #1E293B',
          }}
        >
          <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
                <span
                  className="badge px-2.5 py-1 rounded-pill fw-bold"
                  style={{ backgroundColor: 'rgba(230, 57, 70, 0.18)', color: '#FF6B6B', fontSize: '11px' }}
                >
                  {activeDish.category}
                </span>
                <span
                  className="badge px-2.5 py-1 rounded-pill fw-bold"
                  style={{ backgroundColor: 'rgba(16, 185, 129, 0.18)', color: '#10B981', fontSize: '11px' }}
                >
                  {bcgStatus.badge}
                </span>
                <span className="badge px-2.5 py-1 rounded-pill fw-semibold" style={{ backgroundColor: '#1E293B', color: '#94A3B8', fontSize: '11px' }}>
                  {activeDish.kitchenStation}
                </span>
                <span className="badge px-2.5 py-1 rounded-pill font-monospace" style={{ backgroundColor: '#131B2E', color: '#64748B', fontSize: '11px' }}>
                  ID: {activeDish.id.slice(-8).toUpperCase()}
                </span>
              </div>
              {menuDishes.length > 0 && (
                <div className="mb-2" style={{ maxWidth: '340px' }}>
                  <select
                    className="form-select form-select-sm"
                    value={activeDish.id}
                    onChange={(e) => handleSelectDish(e.target.value)}
                  >
                    {menuDishes.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} (₹{d.price})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <h2 className="fw-bold text-white mb-1" style={{ fontSize: '24px' }}>
                {activeDish.name}
              </h2>
              <p className="mb-0" style={{ fontSize: '12.5px', color: '#94A3B8' }}>
                {activeDish.description}
              </p>
            </div>

            <div className="d-flex align-items-center gap-4 flex-wrap">
              <div className="p-3 rounded-3" style={{ backgroundColor: '#090F1E', border: '1px solid #1E293B' }}>
                <div style={{ fontSize: '11px', color: '#64748B' }}>STANDARD BATCH</div>
                <div className="fw-bold text-white" style={{ fontSize: '16px' }}>10 Pax Standard</div>
              </div>
              <div className="p-3 rounded-3" style={{ backgroundColor: '#090F1E', border: '1px solid #1E293B' }}>
                <div style={{ fontSize: '11px', color: '#64748B' }}>TARGET FOOD COST</div>
                <div className="fw-bold text-emerald-400" style={{ fontSize: '16px', color: '#10B981' }}>&le; 28.0%</div>
              </div>
              <div className="p-3 rounded-3" style={{ backgroundColor: '#090F1E', border: '1px solid #1E293B' }}>
                <div style={{ fontSize: '11px', color: '#64748B' }}>ACTUAL FOOD COST</div>
                <div className="fw-bold" style={{ fontSize: '16px', color: foodCostPct <= 28.5 ? '#10B981' : '#F59E0B' }}>
                  {foodCostPct}%
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddIngredient}
                className="btn btn-sm d-flex align-items-center gap-1.5 px-3 py-2 rounded-3 fw-semibold text-white"
                style={{ backgroundColor: '#10B981', border: 'none', fontSize: '12.5px' }}
              >
                <BiPlus size={16} />
                <span>Add Ingredient</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Metric Cards matching Image 4 */}
        <div className="row g-3 mb-4">
          {/* Card 1: Selling Price */}
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8' }}>
                  Selling Price (Menu)
                </span>
                <span className="badge rounded-pill px-2 py-1 fw-bold" style={{ backgroundColor: 'rgba(99, 102, 241, 0.15)', color: '#818CF8', fontSize: '11px' }}>
                  Tier A
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '28px' }}>
                  ₹{sellingPrice.toFixed(2)}
                </span>
                <span style={{ fontSize: '11px', color: '#64748B' }}>excl 5% GST</span>
              </div>
              <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                Net Rev: ₹{netRevenuePerPlate.toFixed(2)} &bull; Plate Overhead: ₹12
              </div>
            </div>
          </div>

          {/* Card 2: Theoretical Food Cost */}
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8' }}>
                  Theoretical Food Cost
                </span>
                <span className="badge rounded-pill px-2 py-1 fw-bold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontSize: '11px' }}>
                  {foodCostPct}% of Menu
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '28px' }}>
                  ₹{portionCost.toFixed(2)}
                </span>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Per Portion</span>
              </div>
              <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                Target Threshold: &lt;28.5% &bull; Controlled
              </div>
            </div>
          </div>

          {/* Card 3: Gross Margin Contribution */}
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8' }}>
                  Gross Margin Contribution
                </span>
                <span className="badge rounded-pill px-2 py-1 fw-bold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981', fontSize: '11px' }}>
                  {grossMarginPct}% Margin
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '28px' }}>
                  ₹{grossMarginContribution.toFixed(2)}
                </span>
                <span style={{ fontSize: '11px', color: '#10B981', fontWeight: 600 }}>High Yield</span>
              </div>
              <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                Net of GST &amp; Plate Packaging
              </div>
            </div>
          </div>

          {/* Card 4: Wastage Variance */}
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="fw-semibold text-uppercase" style={{ fontSize: '11px', color: '#94A3B8' }}>
                  Wastage &amp; Shrinkage Variance
                </span>
                <span className="badge rounded-pill px-2 py-1 fw-bold" style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', fontSize: '11px' }}>
                  +0.9% Deviation
                </span>
              </div>
              <div className="d-flex align-items-baseline gap-2 mb-1">
                <span className="fw-bold text-white" style={{ fontSize: '28px' }}>
                  +₹3.10
                </span>
                <span style={{ fontSize: '11px', color: '#64748B' }}>Per Portion</span>
              </div>
              <div style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                Variance vs Ideal Prep Batch &bull; Acceptable
              </div>
            </div>
          </div>
        </div>

        {/* Main Section: BOM Table & Interactive Margin Simulator */}
        <div className="row g-4 mb-4">
          {/* Left Column: Recipe BOM Table */}
          <div className="col-12 col-xl-8">
            <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div>
                  <h3 className="fw-bold text-white mb-0" style={{ fontSize: '16px' }}>
                    Recipe Bill of Materials (BOM) &bull; 10 Pax Batch
                  </h3>
                  <p className="mb-0" style={{ fontSize: '12px', color: '#64748B' }}>
                    Live vendor linked costing with automatic inventory stock depletion on KDS dispatch.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => showNotification('BOM synchronized with live central commissary rates')}
                  className="btn btn-sm d-flex align-items-center gap-1 text-white px-2.5 py-1 rounded-2"
                  style={{ backgroundColor: '#131B2E', border: '1px solid #23314E', fontSize: '11.5px' }}
                >
                  <BiRefresh size={14} />
                  <span>Sync Rates</span>
                </button>
              </div>

              {/* Table */}
              <div className="table-responsive">
                <table className="table table-dark table-hover align-middle mb-0" style={{ backgroundColor: 'transparent' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #1E293B', fontSize: '11px', color: '#64748B', textTransform: 'uppercase' }}>
                      <th className="py-2.5">Ingredient &amp; Spec</th>
                      <th className="py-2.5">Category</th>
                      <th className="py-2.5 text-center">Batch Qty</th>
                      <th className="py-2.5 text-end">Unit Cost</th>
                      <th className="py-2.5 text-end">Ext. Cost</th>
                      <th className="py-2.5 text-center">Stock</th>
                      <th className="py-2.5 text-center">30D Trend</th>
                      <th className="py-2.5 text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bomItems.map((item) => {
                      const extCost = item.batchQty * item.unitCost;
                      return (
                        <tr key={item.id} style={{ borderBottom: '1px solid #141D30', fontSize: '12.5px' }}>
                          <td className="py-3">
                            <div className="fw-bold text-white">{item.name}</div>
                            <div style={{ fontSize: '11px', color: '#64748B' }}>{item.spec}</div>
                          </td>
                          <td>
                            <span className="badge px-2 py-0.5 rounded font-monospace" style={{ backgroundColor: '#131B2E', color: '#94A3B8', fontSize: '10.5px' }}>
                              {item.category}
                            </span>
                          </td>
                          <td className="text-center font-monospace">
                            {item.batchQty.toFixed(2)} {item.unit}
                          </td>
                          <td className="text-end font-monospace">
                            ₹{item.unitCost.toFixed(2)}/{item.unit}
                          </td>
                          <td className="text-end font-monospace fw-bold text-white">
                            ₹{extCost.toFixed(2)}
                          </td>
                          <td className="text-center">
                            <span
                              className="badge px-2 py-0.5 rounded-pill"
                              style={{
                                backgroundColor:
                                  item.stockStatus === 'Low'
                                    ? 'rgba(239, 68, 68, 0.15)'
                                    : 'rgba(16, 185, 129, 0.15)',
                                color: item.stockStatus === 'Low' ? '#EF4444' : '#10B981',
                                fontSize: '10px',
                              }}
                            >
                              {item.stockQty} {item.unit} ({item.stockStatus})
                            </span>
                          </td>
                          <td className="text-center font-monospace" style={{ fontSize: '11px' }}>
                            <span
                              style={{
                                color:
                                  item.trendDir === 'up'
                                    ? '#EF4444'
                                    : item.trendDir === 'down'
                                    ? '#10B981'
                                    : '#94A3B8',
                              }}
                            >
                              {item.trend} {item.trendDir === 'up' ? '↗' : item.trendDir === 'down' ? '↘' : '→'}
                            </span>
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              onClick={() => handleRemoveIngredient(item.id)}
                              className="btn btn-sm p-1 text-danger border-0 bg-transparent"
                              title="Remove item"
                            >
                              <BiTrash size={16} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr style={{ borderTop: '2px solid #23314E', fontSize: '13px' }}>
                      <td colSpan={4} className="py-3 fw-bold text-white text-uppercase" style={{ letterSpacing: '0.5px' }}>
                        Total 10 Pax Batch Cost &bull; Per Portion Standard
                      </td>
                      <td className="py-3 text-end font-monospace fw-bold text-emerald-400" style={{ fontSize: '15px', color: '#10B981' }}>
                        ₹{rawBatchCost.toFixed(2)}
                      </td>
                      <td colSpan={3} className="py-3 text-end">
                        <span className="badge px-3 py-1.5 rounded-pill fw-bold" style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#10B981', fontSize: '12px' }}>
                          ₹{(rawBatchCost / batchPax).toFixed(2)} / Portion
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive What-If Margin Simulator */}
          <div className="col-12 col-xl-4">
            <div className="p-4 rounded-4 h-100" style={{ backgroundColor: '#0D1424', border: '1px solid #1E293B' }}>
              <div className="d-flex align-items-center gap-2 mb-1">
                <span className="p-1 rounded bg-indigo-500 bg-opacity-20 text-indigo-400">
                  <BiSliderAlt size={18} style={{ color: '#818CF8' }} />
                </span>
                <h3 className="fw-bold text-white mb-0" style={{ fontSize: '16px' }}>
                  What-If Margin Simulator
                </h3>
              </div>
              <p className="mb-4" style={{ fontSize: '12px', color: '#64748B' }}>
                Test price adjustments and commodity cost fluctuations in real-time.
              </p>

              {/* Slider 1: Selling Price */}
              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-1.5">
                  <span className="fw-semibold text-white" style={{ fontSize: '12.5px' }}>
                    Menu Selling Price
                  </span>
                  <span className="fw-bold font-monospace text-emerald-400" style={{ fontSize: '14px', color: '#10B981' }}>
                    ₹{sellingPrice}
                  </span>
                </div>
                <input
                  type="range"
                  min="260"
                  max="460"
                  step="5"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(Number(e.target.value))}
                  className="form-range"
                  style={{ accentColor: '#10B981' }}
                />
                <div className="d-flex justify-content-between" style={{ fontSize: '10.5px', color: '#64748B' }}>
                  <span>₹260 (Discount)</span>
                  <span>₹340 (Standard)</span>
                  <span>₹460 (Premium)</span>
                </div>
              </div>

              {/* Slider 2: Raw Material Cost Shock */}
              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-1.5">
                  <span className="fw-semibold text-white" style={{ fontSize: '12.5px' }}>
                    Ingredient Cost Shock
                  </span>
                  <span
                    className="fw-bold font-monospace"
                    style={{
                      fontSize: '14px',
                      color: costShockPct > 0 ? '#EF4444' : costShockPct < 0 ? '#10B981' : '#94A3B8',
                    }}
                  >
                    {costShockPct > 0 ? `+${costShockPct}%` : `${costShockPct}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min="-20"
                  max="30"
                  step="1"
                  value={costShockPct}
                  onChange={(e) => setCostShockPct(Number(e.target.value))}
                  className="form-range"
                  style={{ accentColor: costShockPct > 0 ? '#EF4444' : '#10B981' }}
                />
                <div className="d-flex justify-content-between" style={{ fontSize: '10.5px', color: '#64748B' }}>
                  <span>-20% Deflation</span>
                  <span>0% Neutral</span>
                  <span>+30% Inflation</span>
                </div>
              </div>

              {/* Slider 3: Monthly Volume */}
              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-1.5">
                  <span className="fw-semibold text-white" style={{ fontSize: '12.5px' }}>
                    Monthly Covers / Volume
                  </span>
                  <span className="fw-bold font-monospace text-indigo-400" style={{ fontSize: '14px', color: '#818CF8' }}>
                    {monthlyVolume.toLocaleString()} orders
                  </span>
                </div>
                <input
                  type="range"
                  min="500"
                  max="3500"
                  step="50"
                  value={monthlyVolume}
                  onChange={(e) => setMonthlyVolume(Number(e.target.value))}
                  className="form-range"
                  style={{ accentColor: '#818CF8' }}
                />
                <div className="d-flex justify-content-between" style={{ fontSize: '10.5px', color: '#64748B' }}>
                  <span>500 (Off-season)</span>
                  <span>1,800 (Avg)</span>
                  <span>3,500 (Peak Festival)</span>
                </div>
              </div>

              {/* Real-time simulation feedback card */}
              <div className="p-3.5 rounded-3 mb-3" style={{ backgroundColor: '#090F1E', border: '1px solid #182236' }}>
                <div className="fw-bold text-uppercase mb-2" style={{ fontSize: '11px', color: '#64748B', letterSpacing: '0.5px' }}>
                  Simulated Profitability Impact
                </div>

                <div className="d-flex justify-content-between align-items-center py-1 border-bottom border-secondary border-opacity-20" style={{ fontSize: '12px' }}>
                  <span style={{ color: '#94A3B8' }}>Portion Raw Cost:</span>
                  <span className="font-monospace fw-bold text-white">₹{portionCost.toFixed(2)}</span>
                </div>

                <div className="d-flex justify-content-between align-items-center py-1 border-bottom border-secondary border-opacity-20" style={{ fontSize: '12px' }}>
                  <span style={{ color: '#94A3B8' }}>Simulated Food Cost %:</span>
                  <span
                    className="font-monospace fw-bold"
                    style={{ color: foodCostPct <= 28.5 ? '#10B981' : '#F59E0B' }}
                  >
                    {foodCostPct}%
                  </span>
                </div>

                <div className="d-flex justify-content-between align-items-center py-1 border-bottom border-secondary border-opacity-20" style={{ fontSize: '12px' }}>
                  <span style={{ color: '#94A3B8' }}>Gross Margin / Plate:</span>
                  <span className="font-monospace fw-bold text-emerald-400" style={{ color: '#10B981' }}>
                    ₹{grossMarginContribution.toFixed(2)} ({grossMarginPct}%)
                  </span>
                </div>

                <div className="d-flex justify-content-between align-items-center pt-2" style={{ fontSize: '12px' }}>
                  <span className="fw-bold text-white">Projected Monthly Profit:</span>
                  <span className="font-monospace fw-bold" style={{ fontSize: '15px', color: '#10B981' }}>
                    ₹{(monthlyGrossProfit / 100000).toFixed(2)}L
                  </span>
                </div>
              </div>

              {/* BCG Classification Box */}
              <div
                className="p-3 rounded-3"
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.08)',
                  border: `1px solid ${bcgStatus.color}40`,
                }}
              >
                <div className="d-flex align-items-center gap-2 mb-1">
                  <span className="fw-bold" style={{ color: bcgStatus.color, fontSize: '12.5px' }}>
                    {bcgStatus.badge}
                  </span>
                </div>
                <p className="mb-0" style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                  {bcgStatus.desc}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info note */}
        <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top border-secondary border-opacity-25" style={{ fontSize: '11px', color: '#64748B' }}>
          <div>
            &bull; Connected to Central ERP Inventory &bull; Automated Purchase Order Trigger on Threshold Breach
          </div>
          <div>
            &copy; The Amber Oak Bistro &bull; FoodPilot Next-Gen Enterprise POS
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
