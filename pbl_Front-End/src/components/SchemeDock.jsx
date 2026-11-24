import Dock from "./Dock.jsx";
import {
  Bookmark,
  House,
  MessageCircle,
  Search,
  Sparkles,
  ShieldCheck,
  UserRound,
} from "lucide-react";

export default function SchemeDock({
  savedCount = 0,
  currentPage = "home",
  isAssistantOpen = false,
  t = (key) => key,
  onHome,
  onExplore,
  onFindMatch,
  onSaved,
  onAssistant,
  onProfile,
  isAdmin = false,
  onAdmin,
}) {
  const items = [
    {
      icon: <House />,
      label: t("home"),
      active: !isAssistantOpen && currentPage === "home",
      onClick: onHome,
      menu: [
        { label: t("home"), onClick: onHome },
        { separator: true },
        { label: t("explore"), onClick: onExplore },
        { label: t("match"), onClick: onFindMatch },
      ],
    },
    {
      icon: <Search />,
      label: t("explore"),
      active: !isAssistantOpen && currentPage === "explore",
      onClick: onExplore,
    },
    {
      icon: <Sparkles />,
      label: t("match"),
      active: !isAssistantOpen && currentPage === "matcher",
      onClick: onFindMatch,
    },
    {
      icon: <Bookmark />,
      label: t("saved"),
      active: !isAssistantOpen && currentPage === "saved",
      badge: savedCount > 0 ? savedCount : undefined,
      onClick: onSaved,
    },
    {
      icon: <MessageCircle />,
      label: t("askGuide"),
      active: isAssistantOpen,
      onClick: onAssistant,
    },
    { separator: true },
    ...(isAdmin ? [{ icon: <ShieldCheck />, label: "Admin", active: currentPage === "admin", onClick: onAdmin }] : []),
    {
      icon: <UserRound />,
      label: t("profile"),
      active: currentPage === "profile",
      onClick: onProfile,
    },
  ];

  return (
    <div className="scheme-dock-host">
      <Dock
        items={items}
        baseItemSize={48}
        magnification={66}
        panelHeight={64}
        accentColor="#818cf8"
        badgeColor="#4f46e5"
        position="bottom"
        distance={180}
        gap={8}
        roundness={0.5}
        bounce
        autoHide={false}
        tiles
        showLabels
        showIndicators
        showBadges
        theme="indigo"
        className="scheme-dock"
      />
    </div>
  );
}
