import { useEffect, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { AccountScopeChangedError } from "../../../../../packages/api-client/src/index.ts";
import { accountDataScope } from "../../auth/account-data";
import { accountFetch } from "../../auth/client";
import {
  SettingsPreferences,
  loadSettingsPreferences,
} from "./preferences-model";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}
function Unavailable({ label, reason }: { label: string; reason: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label} — unavailable</Text>
      <Text style={styles.secondary}>{reason}</Text>
    </View>
  );
}

export default function SettingsScreen() {
  const [model] = useState(
    () => new SettingsPreferences(accountDataScope, accountFetch),
  );
  const [state, setState] = useState(() => model.read());
  const [active, setActive] = useState(true);
  useEffect(() => {
    let mounted = true;
    void loadSettingsPreferences(model, (snapshot) => {
      if (mounted) setState(snapshot);
    }).catch((error) => {
      if (mounted && error instanceof AccountScopeChangedError)
        setActive(false);
    });
    return () => {
      mounted = false;
    };
  }, [model]);
  async function perform(action: "save" | "review") {
    try {
      const pending = action === "save" ? model.save() : model.load(true);
      setState(model.read());
      await pending;
      setState(model.read());
    } catch (error) {
      if (error instanceof AccountScopeChangedError) setActive(false);
    }
  }
  function edit(field: keyof typeof state.form, value: string) {
    try {
      model.edit(field, value);
      setState(model.read());
    } catch (error) {
      if (error instanceof AccountScopeChangedError) setActive(false);
    }
  }
  if (!active)
    return (
      <View style={styles.screen}>
        <Text style={styles.label}>
          Your session changed. Return to sign-in.
        </Text>
      </View>
    );
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text accessibilityRole="header" style={styles.title}>
        Settings
      </Text>
      <Card title="Account Profile">
        <Text style={styles.label}>Verified account</Text>
        <Text selectable style={styles.secondary}>
          {accountDataScope.capture()?.userId}
        </Text>
        <Text style={styles.secondary}>
          Email and Sign out are in the account header. Account profile editing
          is not enabled.
        </Text>
      </Card>
      <Card title="Health Profile">
        {[
          "Date of birth",
          "Height",
          "Weight",
          "Fitness level",
          "Activity preferences",
          "Nutrition preferences",
          "Wellness preferences",
          "Allergies",
        ].map((label) => (
          <Unavailable
            key={label}
            label={label}
            reason="Health policies and the owner service are not available yet. No values are assumed."
          />
        ))}
      </Card>
      <Card title="Subscription">
        <Unavailable
          label="Manage / Upgrade / Restore"
          reason="Billing is outside this release. No plan, price or entitlement is assumed."
        />
      </Card>
      <Card title="App Preferences">
        {state.busy && (
          <ActivityIndicator
            color="#ff6b00"
            accessibilityLabel="Loading or saving preferences"
          />
        )}
        {state.section?.status === "no_data" && (
          <Text style={styles.secondary}>
            No preferences saved. Nothing is preselected.
          </Text>
        )}
        {state.section?.status === "available" && (
          <View>
            <Text style={styles.secondary}>
              Saved version {state.section.data.version}. Partial preferences.
            </Text>
            <Text style={styles.secondary}>
              Stored: {JSON.stringify(state.section.data)}
            </Text>
          </View>
        )}
        <Text style={styles.label}>Locale</Text>
        <TextInput
          accessibilityLabel="Locale"
          editable={!state.busy && !!state.section}
          autoCapitalize="none"
          autoCorrect={false}
          value={state.form.locale}
          onChangeText={(value) => edit("locale", value)}
          placeholder="Not selected"
          placeholderTextColor="#9ca3af"
          style={styles.input}
        />
        <Text style={styles.label}>Reporting timezone</Text>
        <TextInput
          accessibilityLabel="Reporting timezone"
          editable={!state.busy && !!state.section}
          autoCapitalize="none"
          autoCorrect={false}
          value={state.form.timezone}
          onChangeText={(value) => edit("timezone", value)}
          placeholder="Not selected"
          placeholderTextColor="#9ca3af"
          style={styles.input}
        />
        <Text style={styles.label}>
          Theme preference{!state.form.theme ? " — not selected" : ""}
        </Text>
        <View style={styles.options}>
          {["dark", "light", "system"].map((value) => (
            <Pressable
              key={value}
              disabled={state.busy || !state.section}
              accessibilityRole="radio"
              accessibilityState={{
                checked: state.form.theme === value,
                disabled: state.busy || !state.section,
              }}
              onPress={() => edit("theme", value)}
              style={[
                styles.option,
                state.form.theme === value && styles.selected,
              ]}
            >
              <Text style={styles.label}>{value}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.label}>
          Measurement units{!state.form.unitSystem ? " — not selected" : ""}
        </Text>
        <View style={styles.options}>
          {["metric", "imperial"].map((value) => (
            <Pressable
              key={value}
              disabled={state.busy || !state.section}
              accessibilityRole="radio"
              accessibilityState={{
                checked: state.form.unitSystem === value,
                disabled: state.busy || !state.section,
              }}
              onPress={() => edit("unitSystem", value)}
              style={[
                styles.option,
                state.form.unitSystem === value && styles.selected,
              ]}
            >
              <Text style={styles.label}>
                {value === "metric" ? "kg / cm" : "lb / ft"}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.secondary}>
          Blank fields leave stored values unchanged. Locale does not enable
          translations. Theme is saved; this approved preview remains Dark
          Orange. Canonical units never change.
        </Text>
        {!!state.error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {state.error}
          </Text>
        )}
        {!!state.message && (
          <Text accessibilityLiveRegion="polite" style={styles.secondary}>
            {state.message}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          disabled={state.busy || state.blockedSave || !state.section}
          accessibilityState={{
            disabled: state.busy || state.blockedSave || !state.section,
          }}
          onPress={() => void perform("save")}
          style={[
            styles.button,
            (state.busy || state.blockedSave || !state.section) &&
              styles.disabled,
          ]}
        >
          <Text style={styles.buttonText}>Save preferences</Text>
        </Pressable>
        {(state.blockedSave || !state.section) && (
          <Pressable
            accessibilityRole="button"
            disabled={state.busy}
            onPress={() => void perform("review")}
            style={[styles.option, state.busy && styles.disabled]}
          >
            <Text style={styles.label}>Review latest preferences</Text>
          </Pressable>
        )}
        <Unavailable
          label="Notifications"
          reason="Schedule and activation are not approved. A preference does not grant OS permission."
        />
        <Unavailable
          label="Voice / Camera"
          reason="AI and native feasibility are not enabled. No microphone or camera permission is requested."
        />
      </Card>
      <Card title="Privacy & Security">
        <Text style={styles.secondary}>
          Email codes only. No password, connected providers or other-session
          list are enabled.
        </Text>
        <Unavailable
          label="Export / Delete account"
          reason="Retention, recent OTP reauthentication and cleanup policies require approval."
        />
      </Card>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#111317" },
  content: { padding: 24, paddingBottom: 100, gap: 24 },
  title: { fontSize: 28, lineHeight: 36, color: "#e2e4e9", fontWeight: "700" },
  section: { gap: 12 },
  sectionTitle: { fontSize: 14, fontWeight: "600", color: "#e2bfb0" },
  card: {
    backgroundColor: "#1a1c1f",
    borderColor: "#5a4136",
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    gap: 14,
  },
  row: {
    borderBottomColor: "#5a4136",
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    gap: 4,
  },
  label: { fontSize: 14, lineHeight: 20, color: "#e2e4e9" },
  secondary: { fontSize: 13, lineHeight: 20, color: "#b8aaa2" },
  error: { fontSize: 14, lineHeight: 20, color: "#ffb4ab" },
  input: {
    borderWidth: 1,
    borderColor: "#5a4136",
    backgroundColor: "#0c0e11",
    borderRadius: 8,
    padding: 12,
    color: "#e2e4e9",
    minHeight: 48,
  },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  option: {
    borderWidth: 1,
    borderColor: "#5a4136",
    borderRadius: 8,
    padding: 12,
    minHeight: 48,
    justifyContent: "center",
  },
  selected: { backgroundColor: "#7b3409", borderColor: "#ff6b00" },
  button: {
    backgroundColor: "#ff6b00",
    borderRadius: 8,
    padding: 14,
    minHeight: 48,
    alignItems: "center",
  },
  buttonText: { color: "#111317", fontSize: 14, fontWeight: "600" },
  disabled: { opacity: 0.5 },
});
