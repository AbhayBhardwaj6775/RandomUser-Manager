<template>
  <div>
    <v-text-field v-model="filters.search" label="Filter (Name, Email, City)" class="mb-4" clearable />

    <v-data-table-server
      :headers="headers"
      :items="users"
      :items-length="total"
      :loading="loading"
      v-model:page="page"
      v-model:items-per-page="itemsPerPage"
      item-key="uuid"
      class="elevation-1"
    >
      <template #top>
        <v-toolbar flat>
          <v-toolbar-title>Users</v-toolbar-title>
          <v-spacer></v-spacer>
          <v-btn color="primary" @click="seedUsers" :loading="seeding">Fetch & Seed 1000</v-btn>
        </v-toolbar>
      </template>

      <template #item.action="{ item }">
        <v-btn size="small" variant="text" @click="openEdit(item)">Edit</v-btn>
      </template>

      <template #no-data>
        <v-alert type="info">No users found.</v-alert>
      </template>
    </v-data-table-server>

    <v-dialog v-model="edit.dialog" max-width="500">
      <v-card>
        <v-card-title>Edit User</v-card-title>
        <v-card-text>
          <v-text-field v-model="edit.form.name" label="Name" />
          <v-text-field v-model="edit.form.email" label="Email" />
          <v-text-field v-model="edit.form.city" label="City" />
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn variant="text" @click="closeEdit">Cancel</v-btn>
          <v-btn color="primary" @click="saveEdit" :loading="edit.saving">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const headers = [
  { title: 'Name', key: 'name' },
  { title: 'Email', key: 'email' },
  { title: 'City', key: 'city' },
  { title: 'Action', key: 'action', sortable: false },
];

const users = ref([]);
const total = ref(0);
const loading = ref(false);
const seeding = ref(false);

const page = ref(1);
const itemsPerPage = ref(25);

const filters = ref({ search: '' });

const edit = ref({
  dialog: false,
  saving: false,
  form: { uuid: '', name: '', email: '', city: '' },
});

function buildQuery() {
  const params = new URLSearchParams();
  params.set('page', String(page.value));
  params.set('pageSize', String(itemsPerPage.value));
  const s = filters.value.search.trim();
  if (s) {
    params.set('name', s);
    params.set('email', s);
    params.set('city', s);
  }
  return params.toString();
}

async function fetchUsers() {
  loading.value = true;
  try {
    const q = buildQuery();
    const { data } = await axios.get(`${API_BASE}/api/users?${q}`);
    users.value = data.data;
    total.value = data.total;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
}

async function seedUsers() {
  seeding.value = true;
  try {
    await axios.post(`${API_BASE}/api/users/fetch`);
    await fetchUsers();
  } catch (e) {
    console.error(e);
  } finally {
    seeding.value = false;
  }
}

function openEdit(item) {
  edit.value.form = { uuid: item.uuid, name: item.name, email: item.email, city: item.city };
  edit.value.dialog = true;
}

function closeEdit() {
  edit.value.dialog = false;
  edit.value.form = { uuid: '', name: '', email: '', city: '' };
}

async function saveEdit() {
  edit.value.saving = true;
  try {
    const { uuid, name, email, city } = edit.value.form;
    await axios.put(`${API_BASE}/api/users/${uuid}`, { name, email, city });
    await fetchUsers();
    closeEdit();
  } catch (e) {
    console.error(e);
  } finally {
    edit.value.saving = false;
  }
}

watch([page, itemsPerPage], fetchUsers);
watch(() => filters.value.search, () => { page.value = 1; fetchUsers(); });

onMounted(fetchUsers);
</script>
