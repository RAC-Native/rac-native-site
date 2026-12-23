// The one switch of this site.
// false: before the release. The launcher and Up Your Arsenal say "coming soon" and have no links.
// true:  release day. Every element marked data-when="released" shows, with the link in its data-href.
// Turn it on only when these are public: rac3-native-game with release v0.1.0, rac-native-launcher with a
// release and install.sh on main, RAC1 0.9 and RAC2 0.2. Then run tools/check-links.py --released.
window.RAC_RELEASED = false;
