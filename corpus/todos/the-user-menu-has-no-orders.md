# The user menu has no orders

**Status:** promoted

Promoted 2026-12-09 to [brief 38](../briefs/todo/38-the-cookie-banner-keeps-focus-in-the-page-and-the-user-menu-lists-comenzile-mele.md).

Captured 2026-12-02, during brief 34's Buy walk.

The account menu in the top bar (`frontend/src/core/components/layout/Navbar.tsx:33`) lists Contul meu, Anunțurile
mele, Setări and Deconectare, but not Comenzile mele, so a buyer finds their orders only from the dashboard (brief 34
added the link to its quick actions) or the payment confirmation. A small brief adds the item to the menu.
