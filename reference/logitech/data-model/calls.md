# The calls, in order

**What a client sends Logitech's service to get a configuration out of it**: sign in, find the remote's
record, put catalogue devices on it, give them activities and options, have the service compile the record,
fetch the file, and take things off again. Every step is one operation or a few, and every write is a
single named operation. [The data model](model.md) says what the service stores and what can be asked of
it; [the service](../service.md) says how a request is made and what it answers. This page is
the order the operations go in and what each one has to be given, as a client that only reads files and
never touches a remote uses them.

## The order

| step | operation | on | what it is given | what comes back |
|---|---|---|---|---|
| sign in | `LoginUser` | the security service | an address, a password, `customCredential: null`, `isPersistent: false` | a cookie that carries the session |
| find the record | `GetMyHousehold` | the account manager | nothing | every account record of the household, each with its remotes |
| list its devices | `GetDevicesInAccount` | the device manager | the record as an account id | the record's devices, each by the record's own device id beside the catalogue's manufacturer and model |
| find a device | `SearchGlobalDevices` | the device manager | a manufacturer, a model, a device type of 0, a search type and a most results | catalogue matches, each with its catalogue id |
| add devices | `UpdateMultiple` | the device manager | one operation bag holding an add per device | nothing to read; the device list shows them |
| read their features | `GetUserFeatures` | the user feature manager | the devices by the record's ids | a power and an input feature per device |
| add an activity | `SaveActivities` | the account director | the record and a list of one activity | nothing to read; the activity list shows it |
| read the activities | `.../Account/<record>/ActivityList` | the account director, a `GET` | nothing | the record's activities, ids and orders filled in |
| set an option | `SaveUserFeatures` | the user feature manager | the one feature, changed | nothing to read |
| change a button map | `SaveButtonMaps` | the button mapping manager | the device's whole map | nothing to read |
| read the settings | `.../Account/<record>/Remote/<remote>/Settings` | the account director, a `GET` | nothing | the remote's settings, as the compile takes them |
| compile | `StartCompileWithLocaleAndSettings` | the compile manager | the remote, a locale and those settings | a download address |
| fetch the file | `RemoteConfigurationInJson` | the address the compile gave | the compilation's token | a status, and when done a ZIP |
| take activities off | `DeleteActivities` | the deletion manager | the record and the activities' ids | nothing to read |
| take devices off | `DeleteDevices` | the deletion manager | the record and the devices' ids | nothing to read |

**Nothing in that list writes to a remote.** The compile runs on the service with the remote unplugged and
the file comes back as a file; putting it on a remote is a separate step, the client's, which talks to
the remote over USB.

**A record is a remote's, not a person's.** A household holds one account record per remote, and the devices
and activities hang off the record. Every write below names the record it changes, so the first read
of any session is the household, and the record is chosen there.

## Choosing the record

**A record's model is its `ProductIdentifier`, not its remote's skin field.** A remote on a record carries
`GlobalRemoteSkinId` and `SkinId`, and the first follows the serial the remote was registered with rather
than the model the record is for: a record registered with the serial of a remote of another model reads that
remote's skin there, while the record's own `ProductIdentifier`, `LastProductIdentifier` and
`OriginalProductIdentifier` name its model, which is also the model MyHarmony shows. So a client that is about to write checks the record's `ProductIdentifier` against the
model it means, and a record holding other than one remote is not a record to compile.

**MyHarmony hides models it does not support**, so the household can hold records its screens never show;
the household read is what lists them all.

## Putting devices on

**A device is found in the catalogue first, and chosen by its id.** `SearchGlobalDevices` takes the
manufacturer and the model as typed, a device type of 0 and a search type; type 3 is the one the client's
search box uses, and type 1 finds devices type 3 misses: type 3 answers no match for many models that type 1
finds. A search by model returns near
namesakes, so the match to add is the one whose `Id` is the catalogue id wanted, and a search that returns
none or two of it is not a match. The search wants the manufacturer:
[the device catalogue is its own call](../service.md#the-device-catalogue-is-its-own-call).

**`UpdateMultiple` adds several devices in one call.** Its one argument is an operation bag, an
`OperationBag` naming the record as its `ParentAccount` and holding one `AddDeviceBySearchResultOperation`
per device. Each add names the record again, a fresh GUID as `ReturnIdAsKey`, the name the remote will show
as `DeviceName`, a control port of 7, an infrared transport of 1, a setup state and a state of 1, no SCART
cable and an empty group, and carries the search match whole as its `Match`, typed as a
`PublicDeviceSearchMatch` with the manufacturer and model as typed and a search type of 1.
**A contract object opens with its type marker**: `__type` is the first member of the bag, of each add and of
each match, and the service binds the subclass only when it is.

**A device arrives complete.** Its power feature and its input feature are on the record as soon as it is,
so an activity can name its inputs with nothing saved in between. They are read with
`GetUserFeatures`, which lives at its own base and not beside the device manager.

**The service can refuse an add**, with status 400 and `ErrorCode` 5, "Cannot add device to the remote
attached to the account", from `UserDeviceAdded` or from `CanAddAnotherDeviceToAccount`, on a record holding
no device at all. **That refusal has come before the service stopped serving a remote
altogether**: after about 42 devices had been added to and removed from one record in quick succession, in
thirteen `UpdateMultiple` calls each followed by a compile and a removal, four adds were refused with
`ErrorCode` 5, the record left the household, and every request naming that remote's serial was refused on
every account, while the remote itself kept working. Harmony Desktop then told a person the remote was
disabled, on every account. Whether a serial is refused is a read, `GetGlobalRemote` with the serial, whose
`IsBanished` then answered true, and `IsBanished` is what MyHarmony checks before a sync. Logitech can lift
the refusal.

## Activities, options and maps

**An activity is one `SaveActivities` call**, with the record and a list holding that activity. There is no
list of an activity's devices: its devices are the ones its **roles** name, a role being what a device does
in it, such as showing the picture, taking the volume or changing channels, and a device with no other role
gets a pass through role. A device's input goes on every role of that device, by the input's name as the
catalogue states it. What the role types are is
[the roles](model.md#the-roles-say-what-each-device-is-for).

**The service fills in what the client leaves out.** An activity is saved with no id, no power on or off
order, no start screen and a group of 0, and the activity list read back gives it an id, both orders on its
roles, a start screen, and a group by its type: 1 for a Watch TV activity, 2 for Watch a Movie, 3 for Listen
to Music and 0 for a `Custom` one.
Its type and its group do not choose its activity key alone: which activity a key starts is a button map of
its own.

**Saving an activity that is already there replaces it**, when the save carries its id. That is how steps
are added to the start and end of an activity: the activity as the list returned it, with commands, a channel
or delays of whole seconds in `EnterActions` and `LeaveActions`, numbered the way the client's grids number
them. On a remote that is not a hub, an activity's power and input steps are not actions at all but its roles'
`PowerOnOrder`, `PowerOffOrder` and `SelectedInput`, so a start step is numbered after the devices it powers
on, an end step from 1, and adding end steps moves every device's power off order up by as many, which the
save carries back onto the roles. A command is named as the record's `FunctionList` names it,
[what a device's commands are called](model.md#what-a-devices-commands-are-called). A save with nothing changed
carries the stored power on order, which then decides the order a compile switches devices on in,
[compiling](../service.md#compiling).

**A device's options are features.** MyHarmony's "keep this device on when switching Activities" is
`IsPoweredOnBetweenActivities` in the device's power feature, saved with `SaveUserFeatures` as that one
feature marked completed, every other member as it was read.

**Which button sends what is a button map**, read with `GetButtonMaps` and saved whole with `SaveButtonMaps`:
saving one button saves the device's whole map, and which activity an activity key starts is a map too,
[button maps](../service.md#button-maps). A Harmony 350 keeps its favourite channels on another map, saved
with another operation, on the same page.

## Compiling and fetching

**The compile takes the remote's settings.** The client reads them from the record's account scoped settings
address and sends them back unchanged with the remote's id and a locale, `en-US` among them, to
`StartCompileWithLocaleAndSettings`. The answer carries a `DownloadUrl` whose query holds the
compilation's id.

**The file is polled for**: `/RemoteConfiguration` in the download address becomes
`/json2/RemoteConfigurationInJson`, and a `POST` there with the compilation's id as `token` answers with the
compiler's status. **The answer is not JSON**: it opens with a short XML element whose `status`
attribute is `Pending`, `Compiling`, `Successful` or `Error`, and when it is `Successful` a ZIP follows it, so
the status is read off the raw bytes. MyHarmony asks again every three seconds while the
status is pending or compiling. What the ZIP holds is
[compiling](../service.md#compiling).

**A compile can hang.** It answers `Compiling` to about fifty polls and then `ErrorCode` 3, "Internal
Error", from `DeEncrypt`: it was dropped rather than refused, and a compile of the same record started
afresh, or MyHarmony's own sync, goes through. This was seen on a Harmony 650 record and a Harmony 300
record.

**The download address is handed out only by the compile that made it**: it is in no listing, so a client
that stops polling keeps the address if it wants the file later.

## Taking things off

**Activities go before the devices they name.** `DeleteActivities` takes the record and a list of activity
ids, each as the activity list gave it, persisted flag included; `DeleteDevices` takes the record and a list
of the record's device ids. Both are on the deletion manager, both arguments are exactly their declared types
so neither carries a contract marker, and neither returns anything, so the record read back is the
check. MyHarmony's dashboard removes an activity this way.

## What MyHarmony's own sync adds

**A sync is more than the compile.** MyHarmony's dashboard decides whether to offer a sync by asking
`IsUserConfigChanged` and then `IsRemoteSyncRequired`. Its sync, for a remote on the compile route, reads the
remote's settings, starts the compile with them, polls for the file, writes it to the remote, and then calls
`RegisterSuccessfulSync` with the record, the remote and the time. The settings themselves are
saved with `SaveRemoteSettings` by the screens that change them, such as pairing a remote, switching remotes or
a button map screen, and not by the compile. A remote that declares provisioning, a Harmony
Touch, takes another route and never compiles, [compiling](../service.md#compiling).

**A client that sends only the compile leaves the record saying no sync happened**, since the record's sync
dates are written when a sync is registered, [syncing](../service.md#syncing-and-what-the-record-says-about-it).

## The other writes

* **A record and a remote on it**: `AddEntertainmentSystemToMyHousehold`, then `AddRemoteToAccount` with a
  serial the service validates, [registering a remote](../service.md#registering-a-remote).
* **A record taken out of the household**: `RemoveAccountFromHousehold`, on the account manager, which answers
  its result.
* **Devices copied from one record to another**: `MigrateDevicesAndActivities` on the account director, MyHarmony's
  "take the settings from another remote". Its request is wrapped as `request` and typed as a
  `MigrateHarmonyPlatformDevicesAndActivitiesRequest`, naming the source record, the target record, the target's
  household and the devices to copy as a list keyed by the source record, the shape Harmony Desktop's own call
  site builds; the service answers its result and works out which activities can still be built.
* **A device record changed in place**: `UpdateMyData` on the device manager takes whole device records. Asked
  with a device record whose one delay was changed, it answered `ErrorCode` 3, "Internal Error".

**A name is not a promise about what an operation does.** `CompileManager/CommandList` reads like a read and
is the compile: on a record with no device it answers that it failed to compile because the remote has no
device, with the source `StartCompile`. And a reply may open with a byte order mark, the bytes `EF BB BF`,
which a strict JSON parser refuses: replies to the account scoped addresses, `ActivityList`, `FunctionList`
and `DeviceList` among them, have opened with one, though not every time.

## Not known

* What makes the service stop serving a serial, whether it lifts by itself, and how Logitech lifts it.
* Whether `UpdateMyData` takes a change of a device's own fields at all.
* How the Harmony 300's favourites screen saves its channels.

## Where this is in Logitech's client

* **MyHarmony's sync**: in MyHarmony's decompiled source, the dashboard's remote toolbar view model asks
  `IsUserConfigChanged` and then `IsRemoteSyncRequired`; the remote update manager starts
  `StartCompileWithLocaleAndSettings` with the settings the sync read through `GetRemoteSettings`; the web compiled
  configuration retriever sleeps 3000 milliseconds between polls while the status is `Pending` or `Compiling`; the
  sync's user control model calls `RegisterSuccessfulSync`; and `SaveRemoteSettings` is called from the pairing,
  switching, button mapping, background and settings view models.
