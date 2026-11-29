# Locale variants

`values-en-rUS`, `values-en-rGB` and `values-b+es+419` are full copies of the
base locales with regional wording. They are generated, not edited by hand:

```bash
python3 store/locales/generate-variants.py
```

| Locale | Base | Differences |
|---|---|---|
| `en-US` | `values` | US spelling (`center`) |
| `en-GB` | `values` | `parking space`, `space(s)`, `furthest`, `centre` |
| `es-419` | `values-es` | `carro`, `estacionamiento`, `lugar`, `estacionar` |

`LocaleResourcesTest` requires every locale to define the same 150 names, so
the generated files are full copies. When a string changes in `values` or
`values-es`, rerun the script. `locales_config.xml` lists all twelve resources
(the generic `en`/`es` plus the variants).
