/* Old links such as /#p3 or /#contact pointed into the one-page portfolio, which now lives at /cloud/. */
if (location.hash) location.replace('/cloud/' + location.hash);
