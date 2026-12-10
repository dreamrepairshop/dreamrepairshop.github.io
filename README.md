# Dream Repair Shop

A bilingual CSS5190 project by Attention Dive at The Chinese University of Hong Kong, Shenzhen.

- [Project website](https://dreamrepairshop.github.io/)
- [Standalone game](https://dreamrepairshop.github.io/play.html)
- [Gameplay demonstration](https://dreamrepairshop.github.io/website/assets/video/gameplay_demonstration.mp4)
- [Backup website](https://tangx1219-design.github.io/DreamRepairShop/)
- [Backup standalone game](https://tangx1219-design.github.io/DreamRepairShop/play.html)

## Update the site

After committing approved changes, run **Deploy Dream Repair Shop** in GitHub Actions. Set the repository's Pages source to **GitHub Actions**. The workflow downloads and verifies the existing `chapter-1-v4.0.4` WebGL release and verifies the same 22 assets after overlaying the website.

Replace `Project_Website/website/assets/video/gameplay_demonstration.mp4` to update the video. Increment `video.version` in `Project_Website/website/content.js` and update the metadata as needed. Replace `cover.webp` alongside the MP4 to change the poster. Update member and joint contributions in the `team` section of the same configuration file.

Game saves are stored by the browser for each origin. Saves at the backup address remain available there.
