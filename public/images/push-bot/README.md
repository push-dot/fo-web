# App screens on the home page

The page loads `shot-<name>-<width>.webp` in widths 404, 444 and 660.

To replace a screen, put the new `shot-<name>-v<next number>.png` (660 px wide or larger; a new name, so that no cache shows the old picture, and the same name in the code) here and run this in this folder (needs `ffmpeg` and `cwebp`). It writes the WebP files. Delete the PNG afterwards.

```sh
for f in shot-*.png; do for w in 404 444 660; do ffmpeg -v error -y -i "$f" -vf "scale=$w:-2:flags=lanczos" -f image2pipe -c:v png - | cwebp -quiet -q 85 -m 6 -sharp_yuv -metadata none -o "${f%.png}-$w.webp" -- -; done; done
```
