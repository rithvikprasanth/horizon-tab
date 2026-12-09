# Move these into .github/workflows

GitHub only runs workflow files from `.github/workflows/`. Move both files there before your first push:

```
mkdir .github\workflows
move github-workflows\*.yml .github\workflows\
rmdir /s /q github-workflows
```

- `check.yml`: validates manifest.json and every script on each push
- `release.yml`: tag `vX.Y.Z` to build and publish HorizonTab.zip
