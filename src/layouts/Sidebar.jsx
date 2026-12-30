import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import { Offcanvas } from "bootstrap";
import PerfectScrollbar from "perfect-scrollbar";
import "perfect-scrollbar/css/perfect-scrollbar.css";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  FiHome,
  FiBook,
  FiChevronDown,
  FiUsers,
  FiUserPlus,
  FiList,
  FiDollarSign,
  FiPlusCircle,
  FiClipboard,
  FiFileText,
  FiBarChart2,
  FiTrendingUp,
  FiBriefcase,
  FiMessageSquare,
  FiLogOut,
  FiSettings,
  FiAward,
  FiDatabase,
  FiCheckCircle,
  FiCheckSquare,
  FiLock,
  FiShield,
  FiClock,
  FiZap,
  FiArrowUpRight,
  FiRepeat,
  FiPercent,
  FiUserCheck,
  FiPieChart,
  FiLayers,
  FiGrid,
  FiEdit,
  FiPackage,
  FiLifeBuoy,
  FiTrash2,
} from "react-icons/fi";
import { FaBook, FaBalanceScale } from "react-icons/fa";
import AppBrandLogo from "../components/common/AppBrandLogo";
import { useDispatch, useSelector } from "react-redux";
import { signOutUser } from "../utils/signOut";
import { setSelectedFirmId } from "../store/slices/firmSlice";
import { filterMenuByPermissions, isOwner } from "../utils/permissions";
import { canUseLocalSoftwareDbTools } from "../utils/localTenantSetup";
import useOwnerLimits from "../hooks/useOwnerLimits";

const DESKTOP_MEDIA = "(min-width: 992px)";
const SIDEBAR_ICONS_ONLY_KEY = "khataboss-sidebar-icons-only";

const readIconsOnlyPreference = () => {
  try {
    return localStorage.getItem(SIDEBAR_ICONS_ONLY_KEY) === "1";
  } catch {
    return false;
  }
};

const Sidebar = () => {
  const location = useLocation();
  const [openSubmenus, setOpenSubmenus] = useState({});
  const [iconsOnly, setIconsOnly] = useState(readIconsOnlyPreference);
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia(DESKTOP_MEDIA).matches
  );
  const iconsOnlyActive = isDesktop && iconsOnly;
  const [iconPopover, setIconPopover] = useState(null);
  const hidePopoverTimerRef = useRef(null);
  const pinnedMenuIdRef = useRef(null);
  const primaryScrollRef = useRef(null);
  const scrollbarRef = useRef(null);
  const dispatch = useDispatch();
  const { firms, selectedFirmId } = useSelector((state) => state.firm);
  const user = useSelector((state) => state.auth.user);
  const { canAddFirm, canAddStaff } = useOwnerLimits();

  const handleLogout = async (e) => {
    e.preventDefault();
    await signOutUser(dispatch);
  };

  const handleFirmChange = (e) => {
    dispatch(setSelectedFirmId(e.target.value));
  };

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MEDIA);
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const wrapper = document.querySelector(".layout-wrapper");
    if (!wrapper) return undefined;
    wrapper.classList.toggle("layout-wrapper--sidebar-icons-only", iconsOnlyActive);
    return () => wrapper.classList.remove("layout-wrapper--sidebar-icons-only");
  }, [iconsOnlyActive]);

  useEffect(() => {
    if (!isDesktop) return;
    try {
      localStorage.setItem(SIDEBAR_ICONS_ONLY_KEY, iconsOnly ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [iconsOnly, isDesktop]);

  const clearHidePopoverTimer = useCallback(() => {
    if (hidePopoverTimerRef.current) {
      clearTimeout(hidePopoverTimerRef.current);
      hidePopoverTimerRef.current = null;
    }
  }, []);

  const clearIconPopover = useCallback(() => {
    clearHidePopoverTimer();
    pinnedMenuIdRef.current = null;
    setIconPopover(null);
  }, [clearHidePopoverTimer]);

  const scheduleHideIconPopover = useCallback(() => {
    if (pinnedMenuIdRef.current != null) return;
    clearHidePopoverTimer();
    hidePopoverTimerRef.current = setTimeout(() => setIconPopover(null), 220);
  }, [clearHidePopoverTimer]);

  const popoverPositionFromElement = useCallback((element) => {
    const rect = element.getBoundingClientRect();
    return {
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    };
  }, []);

  const showLabelPopover = useCallback(
    (event, label, icon) => {
      if (!iconsOnlyActive || !label) return;
      clearHidePopoverTimer();
      pinnedMenuIdRef.current = null;
      setIconPopover({
        kind: "label",
        label,
        icon: icon ?? null,
        ...popoverPositionFromElement(event.currentTarget),
      });
    },
    [iconsOnlyActive, clearHidePopoverTimer, popoverPositionFromElement]
  );

  const openMenuPopover = useCallback(
    (element, item, { keepPin = false } = {}) => {
      if (!iconsOnlyActive || !item?.subItems?.length) return;
      clearHidePopoverTimer();
      if (!keepPin) {
        pinnedMenuIdRef.current = null;
      }
      setIconPopover({
        kind: "menu",
        menuId: item.id,
        label: item.label,
        icon: item.icon ?? null,
        subItems: item.subItems,
        ...popoverPositionFromElement(element),
      });
    },
    [iconsOnlyActive, clearHidePopoverTimer, popoverPositionFromElement]
  );

  const toggleMenuPopover = useCallback(
    (event, item) => {
      event.preventDefault();
      event.stopPropagation();
      clearHidePopoverTimer();
      const isPinnedOpen =
        pinnedMenuIdRef.current === item.id &&
        iconPopover?.kind === "menu" &&
        iconPopover.menuId === item.id;
      if (isPinnedOpen) {
        clearIconPopover();
        return;
      }
      pinnedMenuIdRef.current = item.id;
      openMenuPopover(event.currentTarget, item, { keepPin: true });
    },
    [iconPopover, clearIconPopover, clearHidePopoverTimer, openMenuPopover]
  );

  const labelPopoverHandlers = useCallback(
    (label, icon) =>
      iconsOnlyActive
        ? {
            onMouseEnter: (e) => showLabelPopover(e, label, icon),
            onMouseLeave: scheduleHideIconPopover,
            onFocus: (e) => showLabelPopover(e, label, icon),
            onBlur: scheduleHideIconPopover,
          }
        : {},
    [iconsOnlyActive, showLabelPopover, scheduleHideIconPopover]
  );

  const renderPopoverTitle = (popover) => (
    <div className="sidebar-icon-popover__title">
      {popover.icon ? (
        <span className="sidebar-icon-popover__title-icon menu-icon" aria-hidden="true">
          {popover.icon}
        </span>
      ) : null}
      <span className="sidebar-icon-popover__title-text">{popover.label}</span>
    </div>
  );

  const menuPopoverHandlers = useCallback(
    (item) =>
      iconsOnlyActive
        ? {
            onMouseEnter: (e) => {
              clearHidePopoverTimer();
              if (pinnedMenuIdRef.current === item.id) return;
              openMenuPopover(e.currentTarget, item);
            },
            onMouseLeave: () => {
              if (pinnedMenuIdRef.current === item.id) return;
              scheduleHideIconPopover();
            },
          }
        : {},
    [iconsOnlyActive, openMenuPopover, clearHidePopoverTimer, scheduleHideIconPopover]
  );

  useEffect(() => {
    if (!iconsOnlyActive) {
      clearIconPopover();
      return undefined;
    }
    const container = primaryScrollRef.current;
    if (!container) return undefined;
    const onScroll = () => clearIconPopover();
    container.addEventListener("ps-scroll-y", onScroll);
    container.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      container.removeEventListener("ps-scroll-y", onScroll);
      container.removeEventListener("scroll", onScroll);
    };
  }, [iconsOnlyActive, clearIconPopover]);

  useEffect(() => {
    if (!iconsOnlyActive || !iconPopover) return undefined;
    const onPointerDown = (e) => {
      if (e.target.closest("#sidebar") || e.target.closest(".sidebar-icon-popover")) return;
      clearIconPopover();
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [iconsOnlyActive, iconPopover, clearIconPopover]);

  useEffect(
    () => () => {
      if (hidePopoverTimerRef.current) clearTimeout(hidePopoverTimerRef.current);
    },
    []
  );

  useEffect(() => {
    const container = primaryScrollRef.current;
    if (!container) return undefined;

    const ps = new PerfectScrollbar(container, {
      suppressScrollX: true,
      wheelPropagation: false,
    });
    scrollbarRef.current = ps;

    const rail = container.querySelector(".ps__rail-y");
    if (rail) rail.style.opacity = "0";

    const showRail = () => {
      if (rail) rail.style.opacity = "0.6";
    };
    const hideRail = () => {
      if (rail) rail.style.opacity = "0";
    };

    container.addEventListener("mouseenter", showRail);
    container.addEventListener("mouseleave", hideRail);
    container.addEventListener("ps-scroll-y", () => {
      showRail();
      clearTimeout(container.scrollTimeout);
      container.scrollTimeout = setTimeout(hideRail, 1500);
    });

    return () => {
      container.removeEventListener("mouseenter", showRail);
      container.removeEventListener("mouseleave", hideRail);
      scrollbarRef.current = null;
      ps.destroy();
    };
  }, []);

  const toggleSubmenu = (id) => {
    setOpenSubmenus((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isIconsOnlyMenuOpen = (menuId) =>
    iconsOnlyActive &&
    iconPopover?.kind === "menu" &&
    iconPopover.menuId === menuId;

  const toggleSidebarWidth = () => {
    clearIconPopover();
    setIconsOnly((prev) => {
      if (!prev) setOpenSubmenus({});
      return !prev;
    });
  };

  const handleBrandLogoClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSidebarWidth();
  };

  const allMenuItems = useMemo(
    () => [
      { id: "home", label: "Home", icon: <FiHome />, path: "/home" },
      {
        id: "daybook",
        label: "Daybook",
        icon: <FiBook />,
        path: "/daybook",
        permission: "reports.daybook",
      },
      {
        id: "accounts",
        label: "Account",
        icon: <FiDollarSign />,
        anyOf: ["account.view", "account.create"],
        subItems: [
          { label: "Account List", path: "/account/list", icon: <FiList />, permission: "account.view" },
          { label: "Add Account", path: "/account/add", icon: <FiPlusCircle />, permission: "account.create" },
        ],
      },
      {
        id: "personal-expenses",
        label: "Expenses",
        icon: <FiRepeat />,
        anyOf: ["expense.view", "expense.create", "account.view", "account.transfer"],
        subItems: [
          {
            label: "Add Expense",
            path: "/account/transfer/add",
            icon: <FiPlusCircle />,
            anyOf: ["expense.create", "account.transfer"],
          },
          {
            label: "Expenses List",
            path: "/account/transfer/list",
            icon: <FiList />,
            anyOf: ["expense.view", "account.view", "account.transfer"],
          },
        ],
      },
      {
        id: "users",
        label: "Customer",
        icon: <FiUsers />,
        anyOf: ["user.view", "user.create"],
        subItems: [
          { label: "Add Customer", path: "/user/add", icon: <FiUserPlus />, permission: "user.create" },
          { label: "All Customer", path: "/user/grid", icon: <FiUsers />, permission: "user.view" },
          { label: "Deleted Customer List", path: "/user/deleted-list", icon: <FiTrash2 />, permission: "user.view" },
          { label: "Auction Customer List", path: "/user/auction-list", icon: <FiAward />, permission: "loan.auction" },
        ],
      },
      {
        id: "finance",
        label: "Finance",
        icon: <FiTrendingUp />,
        permission: "finance.view",
        subItems: [
          { label: "Active Finance List", path: "/finance/active-list", icon: <FiCheckCircle />, permission: "finance.view" },
          { label: "Comp Finance List", path: "/finance/completed-list", icon: <FiCheckSquare />, permission: "finance.view" },
          { label: "Close Finance List", path: "/finance/close-list", icon: <FiLock />, permission: "finance.view" },
          { label: "Today Pending EMI", path: "/finance/today-pending-emi", icon: <FiClock />, permission: "finance.view" },
          { label: "All Finance List", path: "/finance/all-list", icon: <FiGrid />, permission: "finance.view" },
        ],
      },
      {
        id: "loan",
        label: "Loan",
        icon: <FiClipboard />,
        permission: "loan.view",
        subItems: [
          { label: "Active Loan List", path: "/loan/active-list", icon: <FiZap />, permission: "loan.view" },
          { label: "Pending Interest List", path: "/loan/pending-interest-list", icon: <FiClock />, permission: "loan.view" },
          { label: "Today Pending Interest", path: "/loan/today-pending-interest-list", icon: <FiClock />, permission: "loan.view" },
          { label: "Release Loan List", path: "/loan/release-list", icon: <FiArrowUpRight />, permission: "loan.release" },
          { label: "Auction Loan List", path: "/loan/auction-list", icon: <FiAward />, permission: "loan.auction" },
          { label: "Transfer Loan List", path: "/loan/transfer-list", icon: <FiRepeat />, permission: "loan.transfer" },
          { label: "All Loan List", path: "/loan/all-list", icon: <FiList />, permission: "loan.view" },
        ],
      },
      {
        id: "money-lender",
        label: "M Lender",
        icon: <FiBriefcase />,
        anyOf: ["moneyLender.view", "moneyLender.create"],
        subItems: [
          { label: "Add Money Lender", path: "/money-lender/add", icon: <FiPlusCircle />, permission: "moneyLender.create" },
          { label: "Money Lender List", path: "/money-lender/list", icon: <FiBriefcase />, permission: "moneyLender.view" },
        ],
      },
      {
        id: "staff",
        label: "Staff",
        icon: <FiUserCheck />,
        anyOf: ["staff.view", "staff.create"],
        subItems: [
          { label: "Add Staff", path: "/staff/add", icon: <FiUserPlus />, permission: "staff.create" },
          { label: "Staff List", path: "/staff/grid", icon: <FiUserCheck />, permission: "staff.view" },
        ],
      },
      {
        id: "book",
        label: "Book",
        icon: <FaBook />,
        path: "/book",
        permission: "account.view",
      },
      {
        id: "stock",
        label: "Stocks",
        icon: <FiPackage />,
        path: "/stock/grid",
        anyOf: ["stock.view", "loan.view"],
        activePathPrefix: "/stock",
      },
      {
        id: "ledger",
        label: "Ledger",
        icon: <FiLayers />,
        anyOf: ["loan.view", "account.view"],
        subItems: [
          { label: "Loan Ledger", path: "/ledger/loan", icon: <FiFileText />, permission: "loan.view" },
          { label: "Loan Stock Ledger", path: "/ledger/loan-stock", icon: <FiBook />, permission: "loan.view" },
          { label: "Transferred Loan Ledger", path: "/ledger/transferred-loan", icon: <FiRepeat />, permission: "loan.view" },
          { label: "Interest Ledger", path: "/ledger/interest", icon: <FiPercent />, permission: "loan.view" },
          { label: "Loan Item", path: "/ledger/loan-item", icon: <FiPackage />, permission: "loan.view" },
        ],
      },
      {
        id: "trial-balance",
        label: "Trial B/L",
        icon: <FaBalanceScale />,
        path: "/trial-balance",
        permission: "reports.trialBalance",
      },
      {
        id: "balance-sheet",
        label: "B/L Sheet",
        icon: <FiBarChart2 />,
        path: "/balance-sheet",
        permission: "reports.balanceSheet",
      },
      {
        id: "profit-loss",
        label: "P/L Report",
        icon: <FiPieChart />,
        path: "/profit-loss",
        permission: "reports.profitLoss",
      },
      {
        id: "firm",
        label: "Firm",
        icon: <FiGrid />,
        anyOf: ["firm.view", "firm.create"],
        subItems: [
          { label: "Add Firm", path: "/firm/add", icon: <FiPlusCircle />, permission: "firm.create" },
          { label: "Firm List", path: "/firm/list", icon: <FiGrid />, permission: "firm.view" },
        ],
      },
      {
        id: "sms",
        label: "SMS",
        icon: <FiMessageSquare />,
        path: "/sms",
        anyOf: [
          "sms.view",
          "sms.manage",
          "sms.whatsappView",
          "sms.whatsappManage",
          "sms.textView",
          "sms.textManage",
          "sms.emailView",
          "sms.emailManage",
        ],
      },
      {
        id: "logs",
        label: "Logs",
        icon: <FiFileText />,
        path: "/logs",
        permission: "reports.logs",
      },
      {
        id: "settings",
        label: "Settings",
        icon: <FiSettings />,
        subItems: [
          { label: "Rate", path: "/rate", icon: <FiTrendingUp />, permission: "settings.manage" },
          { label: "Purity", path: "/purity", icon: <FiAward />, permission: "settings.manage" },
          {
            label: "Backup",
            path: "/backup",
            icon: <FiDatabase />,
            anyOf: ["backup.view", "backup.manage"],
          },
          {
            label: "Form Builder",
            path: "/settings/form-customization",
            icon: <FiEdit />,
            anyOf: ["formBuilder.view", "formBuilder.edit"],
          },
          {
            label: "Agreement Builder",
            path: "/settings/agreement-customization",
            icon: <FiFileText />,
            anyOf: ["agreementBuilder.view", "agreementBuilder.edit"],
          },
          {
            label: "KYC Integration",
            path: "/settings/kyc-integration",
            icon: <FiShield />,
            anyOf: ["kyc.view", "kyc.manage"],
          },
          {
            label: "Software settings",
            path: "/settings/software",
            icon: <FiDatabase />,
            offlineLocalDbTools: true,
          },
          // Always allow self password update (no permission key)
          { label: "Update Password", path: "/settings/update-password", icon: <FiLock /> },
        ],
      },
      {
        id: "support",
        label: "Support",
        icon: <FiLifeBuoy />,
        path: "/support",
        ownerOnly: true,
      },
      { id: "logout", label: "Sign Out", icon: <FiLogOut />, path: "/logout" },
    ],
    []
  );

  const menuItems = useMemo(() => {
    const filtered = filterMenuByPermissions(allMenuItems, user);
    const withLimits = filtered
      .map((item) => {
        if (!item.subItems?.length) return item;
        const subItems = item.subItems.filter((sub) => {
          if (sub.offlineLocalDbTools && !canUseLocalSoftwareDbTools(user)) return false;
          if (sub.path === "/firm/add" && !canAddFirm) return false;
          if (sub.path === "/staff/add" && !canAddStaff) return false;
          return true;
        });
        if (!subItems.length) return null;
        return { ...item, subItems };
      })
      .filter(Boolean);
    if (isOwner(user)) return withLimits;
    return withLimits.filter((item) => !item.ownerOnly);
  }, [allMenuItems, user, canAddFirm, canAddStaff]);

  const scrollableMenuItems = useMemo(
    () => menuItems.filter((item) => item.id !== "logout"),
    [menuItems]
  );

  const logoutMenuItem = useMemo(
    () => menuItems.find((item) => item.id === "logout"),
    [menuItems]
  );

  useEffect(() => {
    scrollbarRef.current?.update();
  }, [openSubmenus, scrollableMenuItems.length]);

  const closeSidebarOnMobile = () => {
    if (window.innerWidth >= 992) return;
    const el = document.getElementById("sidebar");
    if (!el) return;
    const instance = Offcanvas.getInstance(el);
    if (instance) instance.hide();
  };

  const renderMenuItem = (item) => (
    <li key={item.id} className={`p-1 ${item.subItems ? "has-submenu" : ""}`}>
      {item.subItems ? (
        <>
          <div
            className={`submenu-toggle ${
              openSubmenus[item.id] || isIconsOnlyMenuOpen(item.id) ? "active" : ""
            }`}
            role="button"
            tabIndex={0}
            aria-label={item.label}
            aria-expanded={Boolean(openSubmenus[item.id] || isIconsOnlyMenuOpen(item.id))}
            onClick={(e) => {
              if (iconsOnlyActive) {
                toggleMenuPopover(e, item);
                return;
              }
              toggleSubmenu(item.id);
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              if (iconsOnlyActive) {
                toggleMenuPopover(e, item);
                return;
              }
              toggleSubmenu(item.id);
            }}
            {...(iconsOnlyActive ? menuPopoverHandlers(item) : {})}
          >
            <span className="submenu-toggle__main">
              <span className="menu-icon">{item.icon}</span>
              <span className="menu-label">{item.label}</span>
            </span>
            <FiChevronDown
              className={`arrow ${
                openSubmenus[item.id] || isIconsOnlyMenuOpen(item.id) ? "rotated" : ""
              }`}
            />
          </div>

          {!iconsOnlyActive ? (
            <ul className={`submenu collapse ${openSubmenus[item.id] ? "show" : ""}`}>
              {item.subItems.map((sub, idx) => (
                <li key={sub.path || `${item.id}-${idx}`}>
                  <NavLink
                    to={sub.path}
                    className={({ isActive }) => (isActive ? "active sub-active" : "")}
                    onClick={closeSidebarOnMobile}
                  >
                    {sub.icon ? (
                      <span className="sub-icon" aria-hidden="true">
                        {sub.icon}
                      </span>
                    ) : null}
                    <span className="sub-label">{sub.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <NavLink
          to={item.path}
          className={({ isActive }) => {
            const prefixActive =
              item.activePathPrefix &&
              location.pathname.startsWith(item.activePathPrefix);
            return isActive || prefixActive ? "active" : "";
          }}
          onMouseDown={() => {
            if (iconsOnlyActive) clearIconPopover();
          }}
          onClick={(e) => {
            if (item.id === "logout") handleLogout(e);
            closeSidebarOnMobile();
            if (iconsOnlyActive) clearIconPopover();
          }}
          {...labelPopoverHandlers(item.label, item.icon)}
        >
          <span className="menu-icon">{item.icon}</span>
          <span className="menu-label">{item.label}</span>
        </NavLink>
      )}
    </li>
  );

  return (
    <div
      className={`offcanvas offcanvas-start sidebar${iconsOnlyActive ? " sidebar--icons-only" : ""}`}
      id="sidebar"
      tabIndex={-1}
    >
      <div className="offcanvas-body p-0 d-flex flex-column">
        <div className="sidebar-profile sidebar-menu-border">
          {isDesktop ? (
            <div className="sidebar-brand">
              <button
                type="button"
                className="sidebar-brand-logo-btn"
                onClick={handleBrandLogoClick}
                aria-label={iconsOnlyActive ? "Expand sidebar" : "Show sidebar icons only"}
                aria-expanded={!iconsOnlyActive}
                {...labelPopoverHandlers(
                  iconsOnlyActive ? "Expand sidebar" : "Collapse sidebar",
                  <AppBrandLogo size={22} />
                )}
              >
                <AppBrandLogo size={36} />
              </button>
              {!iconsOnlyActive ? (
                <Link
                  to="/home"
                  className="sidebar-brand-title text-decoration-none flex-grow-1 min-w-0"
                  onClick={closeSidebarOnMobile}
                  aria-label="Go to home"
                >
                  <h1 className="fw-bold fs-4 mb-0">KhataBoss</h1>
                </Link>
              ) : null}
            </div>
          ) : (
            <Link
              to="/home"
              className="sidebar-brand text-decoration-none"
              onClick={closeSidebarOnMobile}
              aria-label="Go to home"
            >
              <AppBrandLogo size={36} />
              <div>
                <h1 className="fw-bold fs-4 mb-0">KhataBoss</h1>
              </div>
            </Link>
          )}
          <button
            type="button"
            className="btn-close sidebar-close-btn d-lg-none"
            data-bs-dismiss="offcanvas"
            aria-label="Close"
          ></button>
        </div>

        <div className="flex-grow-1 overflow-hidden d-flex flex-column min-h-0">
          <select
            className="form-select sidebar-firm-select p-2 cursor-pointer d-block d-lg-none"
            aria-label="Firm selection"
            value={selectedFirmId}
            onChange={handleFirmChange}
          >
            <option value="all">All Firm</option>
            {firms.map((firm) => (
              <option key={firm.firm_id} value={firm.firm_id}>
                {firm.firm_name}
              </option>
            ))}
          </select>
          <div className="sidebar-menu-scroll flex-grow-1 min-h-0">
            <div
              ref={primaryScrollRef}
              id="sidebar-menu-primary-scroll"
              className="sidebar-menu-primary-scroll"
            >
              <ul className="sidebar-menu">
                {scrollableMenuItems.map(renderMenuItem)}
              </ul>
            </div>
            {logoutMenuItem && (
              <ul className="sidebar-menu sidebar-menu--bottom">
                {renderMenuItem(logoutMenuItem)}
              </ul>
            )}
          </div>
        </div>
      </div>
      {iconsOnlyActive && iconPopover ? (
        <div
          key={
            iconPopover.kind === "menu"
              ? `menu-${iconPopover.menuId}`
              : `label-${iconPopover.label}`
          }
          className={`sidebar-icon-popover sidebar-icon-popover--${iconPopover.kind}`}
          role={iconPopover.kind === "menu" ? "menu" : "tooltip"}
          aria-label={iconPopover.label}
          style={{
            top: `${iconPopover.top}px`,
            left: `${iconPopover.left}px`,
          }}
          onMouseEnter={iconPopover.kind === "menu" ? clearHidePopoverTimer : undefined}
          onMouseLeave={
            iconPopover.kind === "menu"
              ? () => {
                  if (pinnedMenuIdRef.current != null) return;
                  scheduleHideIconPopover();
                }
              : undefined
          }
        >
          {renderPopoverTitle(iconPopover)}
          {iconPopover.kind === "menu" && iconPopover.subItems?.length ? (
            <ul className="sidebar-icon-popover__menu list-unstyled mb-0">
              {iconPopover.subItems.map((sub, idx) => (
                <li key={sub.path || `${iconPopover.menuId}-${idx}`}>
                  <NavLink
                    to={sub.path}
                    className={({ isActive }) =>
                      `sidebar-icon-popover__link${isActive ? " active sub-active" : ""}`
                    }
                    onClick={() => clearIconPopover()}
                  >
                    {sub.icon ? (
                      <span className="sub-icon" aria-hidden="true">
                        {sub.icon}
                      </span>
                    ) : null}
                    <span className="sub-label">{sub.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default Sidebar;
