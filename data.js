// Paper values, in display order. Table 4 follows the paper's column order,
// which differs from the rollout order for the two pick-and-place experts.
const paper = (() => {
  const families = ["Pick & Place", "Push", "Stack · Alt. Gripper", "Open Drawer · Long-Horizon"];
  const tasks = [
    [0, "pick_banana", "Pick Banana"],
    [0, "pick_bread", "Pick Bread"],
    [0, "pick_gum_bottle", "Pick Gum Bottle", 18],
    [0, "pick_eggplant", "Pick Eggplant", 20],
    [1, "push_tissue_box", "Push Tissue Box"],
    [1, "push_bottle", "Push Bottle"],
    [1, "push_cube", "Push Cube", 18],
    [1, "push_cup", "Push Cup", 20],
    [2, "stack_packages", "Stack Packages"],
    [2, "stack_tissue_boxes", "Stack Tissue Boxes"],
    [2, "stack_bowls", "Stack Bowls", 14],
    [2, "stack_cups", "Stack Cups", 16],
    [3, "open_drawer_and_place_banana", "Open Drawer & Place Banana"],
    [3, "open_drawer_and_place_bread", "Open Drawer & Place Bread"],
    [3, "open_drawer_and_place_bottle", "Open Drawer & Place Bottle", 6],
    [3, "open_drawer_and_place_eggplant", "Open Drawer & Place Eggplant", 8]
  ].map(([family, stem, name, successes]) => ({
    family, name, successes, policy: successes === undefined ? "Base Policy" : "Merged Expert",
    video: `${stem}.mp4`, poster: `${stem}.jpg`
  }));

  const suites = ["Spatial", "Object", "Goal", "Long-10"];
  const tables = {
    franka: {
      caption: "Table 4. Known-branch success on Franka Research 3 (%)",
      groups: ["Pick & Place", "Push", "Stack", "Long-horizon drawer"],
      columns: ["Eggplant", "Gum bottle", "Cube", "Cup", "Bowls", "Cups", "Gum bottle", "Eggplant", "Mean"],
      rows: [
        ["Unmerged expert (ref)", 100, 90, 90, 100, 85, 90, 60, 20, 79.38],
        ["MergeVLA_TSV", 100, 70, 80, 95, 30, 40, 15, 30, 57.50],
        ["MergeVLA_TIES", 100, 85, 90, 90, 70, 80, 30, 20, 70.63],
        ["MergeVLA_TA", 100, 70, 95, 95, 50, 90, 0, 30, 66.25],
        ["BasisMerge_EM (Ours)", 100, 90, 90, 100, 70, 80, 30, 40, 75.00]
      ]
    },
    libero: {
      caption: "Table 7. Raw success over 2,000 episodes (500 per suite)",
      columns: ["Router", ...suites, "Total", "Success"],
      rows: [
        ["TA + TM", "Known", 462, 496, 474, 356, 1788, 89.40],
        ["KnOTS + TM", "Known", 461, 496, 468, 351, 1776, 88.80],
        ["TSV + TM", "Known", 410, 495, 452, 324, 1681, 84.05],
        ["TIES + TM", "Known", 454, 495, 482, 310, 1741, 87.05],
        ["EMR", "Known", 257, 493, 399, 307, 1456, 72.80],
        ["BasisMerge + EM", "Learned", 468, 495, 461, 390, 1814, 90.70]
      ]
    },
    short: {
      caption: "Table 6. Raw success over 400 episodes (100 per suite)",
      columns: ["Router", ...suites, "Total", "Success"],
      rows: [
        ["Unmerged source (ref)", "Known", 98, 99, 93, 80, 370, 92.50],
        ["Hybrid source VLMs (ref)", "Known", 97, 98, 97, 81, 373, 93.25],
        ["TA + TM", "Known", 93, 99, 89, 71, 352, 88.00],
        ["KnOTS + TM", "Known", 94, 100, 95, 75, 364, 91.00],
        ["TSV + TM", "Known", 83, 99, 87, 69, 338, 84.50],
        ["TIES + TM", "Known", 91, 99, 93, 61, 344, 86.00],
        ["EMR", "Known", 54, 99, 80, 61, 294, 73.50],
        ["BasisMerge + TM", "Known", 94, 98, 94, 82, 368, 92.00],
        ["BasisMerge + EM (λ = 0.4)", "Known", 94, 100, 88, 70, 352, 88.00],
        ["BasisMerge + EM (λ = 0.6)", "Known", 96, 99, 92, 79, 366, 91.50],
        ["BasisMerge + EM (λ = 0.6)", "Learned", 98, 99, 89, 79, 365, 91.25]
      ]
    },
    normalized: {
      caption: "Table 1. Routing-normalized LIBERO statistic (%)",
      columns: [...suites, "S/Rc", "Pooled"],
      rows: [
        ["Unmerged source (no router)", 98, 99, 93, 80, "—", 92.50],
        ["MergeVLA_TA", 96, 99, 93.10, 69.86, "252/281", 89.68],
        ["MergeVLA_EMR", 52.94, 99, 70.37, 67.95, "180/222", 81.08],
        ["MergeVLA_TSV", 86.27, 99, 86, 70.59, "234/269", 86.99],
        ["MergeVLA_TIES", 94.44, 98.92, 89.80, 66.67, "245/283", 86.57],
        ["MergeVLA_KnOTS", 94, 100, 93.10, 74.32, "256/282", 90.78],
        ["BasisMerge_TM", 97.06, 98, 91.30, 82.43, "234/254", 92.13],
        ["BasisMerge_EM (λ = 0.4)", 92.31, 100, 96, 76.19, "189/211", 89.57],
        ["BasisMerge_EM (λ = 0.6)", 100, 98.88, 96.15, 73.81, "191/215", 88.84]
      ]
    },
    plus: {
      caption: "Table 2. Frozen transfer to LIBERO-Plus (%)",
      columns: ["Texture", "Viewpoint", "Language", "Lighting", "Layout", "Initial state", "Noise", "Avg."],
      rows: [
        ["Unmerged source (ref)", 84, 72.13, 80.86, 87.61, 70.30, 44.93, 80.44, 74.32],
        ["MergeVLA_TSV", 42.54, 45.48, 42.30, 58.35, 39.49, 21.62, 45.73, 42.21],
        ["MergeVLA_TA", 55.27, 54.02, 49.21, 65.71, 42.59, 25.31, 54.02, 49.45],
        ["MergeVLA_TIES", 53.79, 52.30, 49.62, 66.81, 45.14, 18.98, 53.44, 48.58],
        ["BasisMerge_TM", 69.39, 62.49, 68, 80.74, 63.29, 31.52, 68.84, 63.47],
        ["BasisMerge_EM", 73.30, 66.20, 70.45, 78.31, 64.34, 32.80, 70.91, 65.19]
      ]
    },
    robotwin: {
      caption: "Table 3. Cross-embodiment success on Place Container Plate (%)",
      columns: ["Aloha-Agilex", "ARX-X5", "Piper", "Avg."],
      rows: [
        ["Unmerged source (ref)", 48.94, 62, 86, 65.65],
        ["MergeVLA_TSV", 18, 0, 22, 13.33],
        ["MergeVLA_TA", 40, 12, 26, 26],
        ["MergeVLA_TIES", 46, 24, 30, 33.33],
        ["BasisMerge_TM", 36, 10, 46, 30.67],
        ["BasisMerge_EM", 42, 14, 64, 40]
      ]
    }
  };

  // Table 5: threshold, task success (%), active source input directions (%).
  const sweep = [
    [0, 0.08, 100.0000], [0.005, 5.50, 80.7975], [0.0075, 38.00, 62.2326],
    [0.01, 69.92, 46.4809], [0.025, 87.17, 13.0218], [0.1, 87.42, 7.0695],
    [0.2, 88.75, 6.5009], [0.3, 88.17, 5.8140], [0.4, 89.08, 4.9181],
    [0.5, 88.58, 3.9296], [0.6, 89.50, 2.9980], [0.7, 90.00, 2.2518],
    [0.8, 88.25, 1.7672], [0.9, 87.67, 1.4559], [1.1, 81.08, 1.0844],
    [1.3, 72.17, 0.8652]
  ];

  const bibtex = "@misc{wang2026basismergecontinualmergingvisionlanguageaction,\n      title={BasisMerge: Continual Merging of Vision-Language-Action Policies with Protected Singular Subspaces},\n      author={Weidong Wang and Yifan Han and Ruojiang Bai and Lu Yin and Hanqing Wang and Weiyu Guo and Qianyi Cai and Keyu Zhu and Weiqing Shen and Wenzhao Lian},\n      year={2026},\n      eprint={2612.47872},\n      archivePrefix={arXiv},\n      primaryClass={cs.RO},\n      url={https://arxiv.org/abs/2612.47872},\n}";
  return { families, tasks, tables, sweep, bibtex };
})();
