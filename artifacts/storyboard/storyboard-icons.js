const storyboardIconPaths = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h14V9.5", "M9.5 21v-6h5v6"],
  chat: ["M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12Z"],
  cards: ["M3 4h8v7H3z", "M13 4h8v7h-8z", "M3 13h8v7H3z", "M13 13h8v7h-8z"],
  run: ["M3 12h4l3-8 4 16 3-8h4"],
  approval: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "m8.5 12 2.5 2.5 4.5-5"],
  workflow: ["M4 4h6v6H4z", "M14 14h6v6h-6z", "M7 10v4a3 3 0 0 0 3 3h4"],
  list: ["M8 6h13", "M8 12h13", "M8 18h13", "M3.5 6h.01", "M3.5 12h.01", "M3.5 18h.01"],
  agent: ["M12 4v3", "M5 8h14v11H5z", "M9 13h.01", "M15 13h.01", "M2 13v2", "M22 13v2"],
  page: ["M14 3H6v18h12V7z", "M14 3v4h4"],
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z", "m21 21-4.3-4.3"],
  settings: ["M4 6h10", "M18 6h2", "M4 12h4", "M12 12h8", "M4 18h12", "M16 4v4", "M10 10v4", "M16 16v4"],
  image: ["M4 5h16v14H4z", "m4 16 5-5 4 4 2-2 5 5", "M15.5 9.5h.01"],
  mail: ["M3 6h18v12H3z", "m3 7 9 6 9-6"],
  user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M4 21a8 8 0 0 1 16 0"],
  storyboard: ["M3 4h8v7H3z", "M13 4h8v7h-8z", "M3 15h18v5H3z"],
  frames: ["M3 5h18v14H3z", "M8 5v14", "M16 5v14"],
  branch: ["M6 3v12", "M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", "M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", "M18 9a9 9 0 0 1-9 9"],
  columns: ["M4 4h16v16H4z", "M9.3 4v16", "M14.7 4v16"],
  code: ["m8 8-4 4 4 4", "m16 8 4 4-4 4"],
  copy: ["M9 9h11v11H9z", "M5 15H4V4h11v1"],
  open: ["M12 15V3", "m7 8 5-5 5 5", "M5 21h14"],
  expand: ["M15 3h6v6", "M9 21H3v-6", "M21 3l-7 7", "M3 21l7-7"],
  previous: ["M19 12H5", "m11 18-6-6 6-6"],
  next: ["M5 12h14", "m13 6 6 6-6 6"],
  close: ["M6 6l12 12", "M18 6 6 18"],
};

const storyboardIconNames = Object.keys(storyboardIconPaths);

function makeStoryboardIcon(name, extraClass) {
  const svgSpace = "http://www.w3.org/2000/svg";
  const paths = storyboardIconPaths[name] || storyboardIconPaths.page;
  const icon = document.createElementNS(svgSpace, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.classList.add("icon");
  if (extraClass) {
    icon.classList.add(extraClass);
  }
  for (const pathData of paths) {
    const path = document.createElementNS(svgSpace, "path");
    path.setAttribute("d", pathData);
    icon.append(path);
  }
  return icon;
}
