// A browser's page translation (Chrome, Edge) replaces text nodes with <font>
// elements behind React's back. React still holds the old nodes, and the next
// time it removes one, or inserts something before one, the browser throws
// "not a child of this node" and the whole page falls to the error screen,
// whose own buttons then fail the same way.
//
// With this in place such a call is carried out as well as it can be: a node
// that is already gone is not removed, and one whose neighbour is gone is
// added at the end of its parent. The translated page can then show a stale
// word or an icon after its label, which beats a crash.
export const tolerateTranslatedDom = () => {
  if (typeof Node !== "function" || !Node.prototype) return;

  const removeChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(
    this: Node,
    child: T,
  ): T {
    if (child.parentNode !== this) return child;
    return removeChild.call(this, child) as T;
  };

  const insertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(
    this: Node,
    node: T,
    before: Node | null,
  ): T {
    const reference = before && before.parentNode === this ? before : null;
    return insertBefore.call(this, node, reference) as T;
  };
};
