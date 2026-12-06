# The calls, in order

**What a client sends Logitech's service to get a configuration out of it**: sign in, find the remote's
record, put catalogue devices on it, give them activities and options, have the service compile the record,
fetch the file, and take things off again. Every step is one operation or a few, and every write is a
single named operation. [The data model](model.md) says what the service stores and what can be asked of
it; [the service](../service.md) says how a request is made and what each answer has been. This page is
the order the operations go in and what each one has to be given, as a client that only reads files and
never touches a remote uses them.

## The order

| step | operation | on | what it is given | what comes back |
|---|---|---|---|---|
| sign in | `LoginUser` | the security service | an address, a password, `customCredential: null`, `isPersistent: false` | a cookie that carries the session[^s132] |
| find the record | `GetMyHousehold` | the account manager | nothing | every account record of the household, each with its remotes[^s135] |
| list its devices | `GetDevicesInAccount` | the device manager | the record as an account id | the record's devices, by the record's own device ids[^r-device-list] |
| find a device | `SearchGlobalDevices` | the device manager | a manufacturer, a model, a device type of 0, a search type and a most results | catalogue matches, each with its catalogue id[^t-logitech-source] |
| add devices | `UpdateMultiple` | the device manager | one operation bag holding an add per device | nothing to read; the device list shows them[^t-harvest-client] |
| read their features | `GetUserFeatures` | the user feature manager | the devices by the record's ids | a power and an input feature per device[^s235] |
| add an activity | `SaveActivities` | the account director | the record and a list of one activity | nothing to read; the activity list shows it[^t-setup-client] |
| read the activities | `.../Account/<record>/ActivityList` | the account director, a `GET` | nothing | the record's activities, ids and orders filled in[^s219] |
| set an option | `SaveUserFeatures` | the user feature manager | the one feature, changed | nothing to read[^t-setup-client] |
| change a button map | `SaveButtonMaps` | the button mapping manager | the device's whole map | nothing to read[^s340] |
| read the settings | `.../Account/<record>/Remote/<remote>/Settings` | the account director, a `GET` | nothing | the remote's settings, as the compile takes them[^s202] |
| compile | `StartCompileWithLocaleAndSettings` | the compile manager | the remote, a locale and those settings | a download address[^s132] |
| fetch the file | `RemoteConfigurationInJson` | the address the compile gave | the compilation's token | a status, and when done a ZIP[^s132][^t-harvest-service] |
| take activities off | `DeleteActivities` | the deletion manager | the record and the activities' ids | nothing to read[^t-setup-client] |
| take devices off | `DeleteDevices` | the deletion manager | the record and the devices' ids | nothing to read[^t-harvest-client] |

**Nothing in that list writes to a remote.** The compile runs on the service with the remote unplugged and
the file comes back as a file[^s58]; putting it on a remote is a separate step, the client's, which talks to
the remote over USB.

**A record is a remote's, not a person's.** A household holds one account record per remote, and the devices
and activities hang off the record[^s135]. Every write below names the record it changes, so the first read
of any session is the household, and the record is chosen there.

## Choosing the record

**A record's model is its `ProductIdentifier`, not its remote's skin field.** A remote on a record carries
`GlobalRemoteSkinId` and `SkinId`, and the first follows the serial the remote was registered with rather
than the model the record is for: records for a Harmony One+, 600, 650 and 700, each registered with the
serial of one other remote, all read the skin of that remote, while each record's own `ProductIdentifier`,
`LastProductIdentifier` and `OriginalProductIdentifier` named its model, which is also the model MyHarmony
shows[^r-skin-field]. So a client that is about to write checks the record's `ProductIdentifier` against the
model it means, and a record holding other than one remote is not a record to compile.

**MyHarmony hides models it does not support**, so the household can hold records its screens never show;
the household read is what lists them all[^s135].

## Putting devices on

**A device is found in the catalogue first, and chosen by its id.** `SearchGlobalDevices` takes the
manufacturer and the model as typed, a device type of 0 and a search type; type 3 is the one the client's
search box uses, and type 1 finds devices type 3 misses[^r-search-type]. A search by model returns near
namesakes, so the match to add is the one whose `Id` is the catalogue id wanted, and a search that returns
none or two of it is not a match[^t-harvest-client]. The search wants the manufacturer:
[the device catalogue is its own call](../service.md#the-device-catalogue-is-its-own-call).

**`UpdateMultiple` adds several devices in one call.** Its one argument is an operation bag, an
`OperationBag` naming the record as its `ParentAccount` and holding one `AddDeviceBySearchResultOperation`
per device. Each add names the record again, a fresh GUID as `ReturnIdAsKey`, the name the remote will show
as `DeviceName`, a control port of 7, an infrared transport of 1, a setup state and a state of 1, no SCART
cable and an empty group, and carries the search match whole as its `Match`, typed as a
`PublicDeviceSearchMatch` with the manufacturer and model as typed and a search type of 1[^t-harvest-client].
**A contract object opens with its type marker**: `__type` is the first member of the bag, of each add and of
each match, and the service binds the subclass only when it is[^t-harvest-client].

**A device arrives complete.** Its power feature and its input feature are on the record as soon as it is,
so an activity can name its inputs with nothing saved in between[^r-features-complete]. They are read with
`GetUserFeatures`, which lives at its own base and not beside the device manager[^s235].

**The service can refuse an add**, with status 400 and `ErrorCode` 5, "Cannot add device to the remote
attached to the account", from `UserDeviceAdded` or from `CanAddAnotherDeviceToAccount`, on a record holding
no device at all[^t-harvest-service]. **That refusal has come before the service stopped serving a remote
altogether**: after about 42 devices had been added to and removed from one record in quick succession, the
adds were refused, the record vanished from the household, and every request naming that remote's serial was
refused on every account, while the remote itself kept working[^r-serial-block]. Whether a serial is refused is
a read, `GetGlobalRemote` with the serial, whose `IsBanished` is what MyHarmony checks before a sync[^r-serial-block].
What triggers it, and whether it ever lifts by itself, is not known[^unchecked].

## Activities, options and maps

**An activity is one `SaveActivities` call**, with the record and a list holding that activity. There is no
list of an activity's devices: its devices are the ones its **roles** name, a role being what a device does
in it, such as showing the picture, taking the volume or changing channels, and a device with no other role
gets a pass through role. A device's input goes on every role of that device, by the input's name as the
catalogue states it[^t-setup-client]. What the role types are is
[the roles](model.md#the-roles-say-what-each-device-is-for).

**The service fills in what the client leaves out.** An activity is saved with no id, no power on or off
order, no start screen and a group of 0, and the activity list read back gives it an id, both orders on its
roles, a start screen, and a group by its type, 0 for a `Custom` one[^r-activity-fill].
Its type and its group do not choose its activity key alone: which activity a key starts is a button map of
its own[^s340].

**Saving an activity that is already there replaces it**, when the save carries its id. That is how steps
are added to the start and end of an activity: the activity as the list returned it, with commands, a channel
or delays of whole seconds in `EnterActions` and `LeaveActions`, numbered the way the client's grids number
them. On a remote that is not a hub, an activity's power and input steps are not actions at all but its roles'
`PowerOnOrder`, `PowerOffOrder` and `SelectedInput`, so a start step is numbered after the devices it powers
on, an end step from 1, and adding end steps moves every device's power off order up by as many, which the
save carries back onto the roles[^t-setup-client]. A command is named as the record's `FunctionList` names it,
[what a device's commands are called](model.md#what-a-devices-commands-are-called). A save with nothing changed
carries the stored power on order, which then decides the order a compile switches devices on in,
[compiling](../service.md#compiling).

**A device's options are features.** MyHarmony's "keep this device on when switching Activities" is
`IsPoweredOnBetweenActivities` in the device's power feature, saved with `SaveUserFeatures` as that one
feature marked completed, every other member as it was read[^t-setup-client][^s340].

**Which button sends what is a button map**, read with `GetButtonMaps` and saved whole with `SaveButtonMaps`:
saving one button saves the device's whole map, and which activity an activity key starts is a map too,
[button maps](../service.md#button-maps). A Harmony 350 keeps its favourite channels on another map, saved
with another operation, on the same page.

## Compiling and fetching

**The compile takes the remote's settings.** The client reads them from the record's account scoped settings
address and sends them back unchanged with the remote's id and a locale, `en-US` among them, to
`StartCompileWithLocaleAndSettings`[^s202][^s132]. The answer carries a `DownloadUrl` whose query holds the
compilation's id.

**The file is polled for**: `/RemoteConfiguration` in the download address becomes
`/json2/RemoteConfigurationInJson`, and a `POST` there with the compilation's id as `token` answers with the
compiler's status[^s132]. **The answer is not JSON**: it opens with a short XML element whose `status`
attribute is `Pending`, `Compiling`, `Successful` or `Error`, and when it is `Successful` a ZIP follows it, so
the status is read off the raw bytes[^t-harvest-service]. MyHarmony asks again every three seconds while the
status is pending or compiling[^r-sync-client]. What the ZIP holds is
[compiling](../service.md#compiling).

**A compile can hang.** One answered `Compiling` to about fifty polls and then `ErrorCode` 3, "Internal
Error", from `DeEncrypt`: it had been dropped rather than refused, and a compile of the same record started
afresh, or MyHarmony's own sync, went through[^r-compile-dropped].

**The download address is handed out only by the compile that made it**: it is in no listing, so a client
that stops polling keeps the address if it wants the file later[^s132].

## Taking things off

**Activities go before the devices they name.** `DeleteActivities` takes the record and a list of activity
ids, each as the activity list gave it, persisted flag included; `DeleteDevices` takes the record and a list
of the record's device ids. Both are on the deletion manager, both arguments are exactly their declared types
so neither carries a contract marker, and neither returns anything, so the record read back is the
check[^t-setup-client][^t-harvest-client]. MyHarmony's dashboard removes an activity this way[^t-setup-client].

## What MyHarmony's own sync adds

**A sync is more than the compile.** MyHarmony's dashboard decides whether to offer a sync by asking
`IsUserConfigChanged` and then `IsRemoteSyncRequired`. Its sync, for a remote on the compile route, reads the
remote's settings, starts the compile with them, polls for the file, writes it to the remote, and then calls
`RegisterSuccessfulSync` with the record, the remote and the time[^r-sync-client]. The settings themselves are
saved with `SaveRemoteSettings` by the screens that change them, such as pairing a remote, switching remotes or
a button map screen, and not by the compile[^r-sync-client]. A remote that declares provisioning, a Harmony
Touch, takes another route and never compiles, [compiling](../service.md#compiling).

**A client that sends only the compile leaves the record saying no sync happened**, since the record's sync
dates are written when a sync is registered, [syncing](../service.md#syncing-and-what-the-record-says-about-it).

## The other writes

* **A record and a remote on it**: `AddEntertainmentSystemToMyHousehold`, then `AddRemoteToAccount` with a
  serial the service validates, [registering a remote](../service.md#registering-a-remote).
* **A record taken out of the household**: `RemoveAccountFromHousehold`, on the account manager[^r-other-writes].
* **Devices copied from one record to another**: `MigrateDevicesAndActivities` on the account director, MyHarmony's
  "take the settings from another remote". Its request is wrapped as `request` and typed as a
  `MigrateHarmonyPlatformDevicesAndActivitiesRequest`, naming the source record, the target record, the target's
  household and the devices to copy as a list keyed by the source record; the service works out which activities
  can still be built[^r-other-writes].
* **A device record changed in place**: `UpdateMyData` on the device manager takes whole device records. The one
  time it was sent, to change one delay of one device, it answered `ErrorCode` 3, "Internal Error"[^r-other-writes].

**A name is not a promise about what an operation does.** `CompileManager/CommandList` reads like a read and
is the compile: on a record with no device it answered that it failed to compile[^r-commandlist]. And a reply
may open with a byte order mark, which a strict JSON parser refuses[^r-bom].

## Not checked

* What makes the service stop serving a serial, and whether it lifts by itself[^unchecked].
* Whether `UpdateMyData` takes a change of a device's own fields at all, given the one internal error[^unchecked].
* How the Harmony 300's favourites screen saves its channels[^unchecked].

[^s132]: Stated by Logitech, by their service. [Section 132](../../../docs/findings.md#s132)
[^s135]: Stated by Logitech, by their service. [Section 135](../../../docs/findings.md#s135)
[^r-device-list]: Stated by Logitech, by their service. Read in the device manager's replies to `GetDevicesInAccount` asked with a record's id, which list each device with the record's own device id beside the catalogue's manufacturer and model.
[^t-logitech-source]: Stated by Logitech, by their service. [The test](../../../packages/remote/test/service/logitech-source.test.ts)
[^t-harvest-client]: Stated by Logitech, in their client. [The test](../../../packages/remote/test/service/harvest.test.ts)
[^s235]: Stated by Logitech, by their service. [Section 235](../../../docs/findings.md#s235)
[^t-setup-client]: Stated by Logitech, in their client. [The test](../../../packages/remote/test/service/setup.test.ts)
[^s219]: Stated by Logitech, by their service. [Section 219](../../../docs/findings.md#s219)
[^s340]: Stated by Logitech, by their service. [Section 340](../../../docs/findings.md#s340)
[^s202]: Stated by Logitech, in their client. [Section 202](../../../docs/findings.md#s202)
[^t-harvest-service]: Stated by Logitech, by their service. [The test](../../../packages/remote/test/service/harvest.test.ts)
[^s58]: Stated by Logitech, by their service. [Section 58](../../../docs/findings.md#s58)
[^r-skin-field]: Stated by Logitech, by their service. Read in the household replies of one account holding seventeen records, sixteen of them registered with one remote's serial for several models: every one of the sixteen read that remote's skin in `GlobalRemoteSkinId`, and each record's three product identifiers named the model MyHarmony displayed for it.
[^r-search-type]: Stated by Logitech, by their service. Read in `SearchGlobalDevices` replies with search type 3, the client's search box's, which answered no match for most models asked, a Panasonic TX-P42GT30E and a Barco 6300 among them, while type 1 found them.
[^r-features-complete]: Stated by Logitech, by their service. Read in `GetUserFeatures` replies for seven catalogue devices just added with `UpdateMultiple` and nothing else saved: each held its power feature and its input feature complete.
[^r-serial-block]: Stated by Logitech, by their service. Read in the replies of one sitting of adds and removals on one record: thirteen `UpdateMultiple` calls putting on about 42 devices, each batch removed after its compile, then four adds refused with `ErrorCode` 5, then a household read without the record; afterwards Harmony Desktop answered for that remote, on other accounts too, "Your Harmony remote is disabled", and `GetGlobalRemote` with its serial answered `IsBanished` true. Logitech lifted the refusal; how is not recorded.
[^unchecked]: Not checked.
[^r-activity-fill]: Stated by Logitech, by their service. Read in the activity list the service returned after four activities were saved through `SaveActivities` with `Id`, `PowerOnOrder`, `PowerOffOrder` and `StartScreen` null and `ActivityGroup` 0: each came back with an id, both orders on its roles and a start screen, and with group 1, 2 and 3 for a Watch TV, a Watch a Movie and a Listen to Music activity and 0 for the `Custom` one.
[^r-sync-client]: Stated by Logitech, in their client. Read in MyHarmony's decompiled source: the dashboard's remote toolbar view model asks `IsUserConfigChanged` and then `IsRemoteSyncRequired`; the remote update manager starts `StartCompileWithLocaleAndSettings` with the settings the sync read through `GetRemoteSettings`; the web compiled configuration retriever sleeps 3000 milliseconds between polls while the status is `Pending` or `Compiling`; the sync's user control model calls `RegisterSuccessfulSync`; and `SaveRemoteSettings` is called from the pairing, switching, button mapping, background and settings view models.
[^r-compile-dropped]: Stated by Logitech, by their service. Read in the polling replies of one compile of a Harmony 650 record, which answered `Compiling` some fifty times and then `ErrorCode` 3 with the source `DeEncrypt`, after which MyHarmony's sync compiled the same record; and of one compile of a Harmony 300 record that ended the same way and was followed by a second compile of the same record that gave its file.
[^r-other-writes]: Stated by Logitech, by their service. Read in two replies to `RemoveAccountFromHousehold`, each answering its result; one reply to `MigrateDevicesAndActivities` sent in the shape Harmony Desktop's own call site builds, answering its result; and one reply to `UpdateMyData` carrying a device record with one delay changed, answering `ErrorCode` 3.
[^r-commandlist]: Stated by Logitech, by their service. Read in the compile manager's reply to `CommandList` on a record holding no device: "Fail to compile : Device count zero for this remote", with the source `StartCompile`.
[^r-bom]: Stated by Logitech, by their service. Read in saved replies: those of one session to the account scoped addresses, `ActivityList`, `FunctionList` and `DeviceList` among them, open with the bytes `EF BB BF`, where later replies to the same addresses do not.
